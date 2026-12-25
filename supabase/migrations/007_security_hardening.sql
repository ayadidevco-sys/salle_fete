-- 007_security_hardening.sql
-- Security hardening migration from Cloudflare Unit Review (FINAL-REPORT.md)
-- Accountant RBAC decision: Option A (strictly read-only).
-- Safe & idempotent: can be re-run cleanly in Supabase SQL Editor.

BEGIN;

-- =====================================================================
-- STEP 2 (Part A): Lock Down `public.payments` Ledger & Cheque Statuses
-- Findings: F-a745f3c64e (High), X-d0edba071e (Medium),
--           X-af5ef98551 (Medium), X-edd60dae2a (Low)
-- =====================================================================

-- 1. Column-level UPDATE privilege: authenticated may ONLY update check_status
REVOKE UPDATE ON public.payments FROM authenticated;
GRANT UPDATE (check_status) ON public.payments TO authenticated;

-- 2. Only `admin` may update check_status, and only on CHECK payments (accountant is read-only)
DROP POLICY IF EXISTS "payments_staff_update" ON public.payments;
DROP POLICY IF EXISTS "payments_admin_update_cheque" ON public.payments;
CREATE POLICY "payments_admin_update_cheque" ON public.payments
  FOR UPDATE TO authenticated
  USING (
    public.current_app_role() = 'admin'
    AND method = 'CHECK'
  )
  WITH CHECK (
    public.current_app_role() = 'admin'
    AND method = 'CHECK'
    AND check_status IN ('PENDING', 'CLEARED', 'BOUNCED')
  );

-- 3. Immutable-ledger guard: reject any UPDATE touching non-check_status columns or non-CHECK rows
CREATE OR REPLACE FUNCTION public.enforce_payment_immutability()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF OLD.method <> 'CHECK' THEN
    RAISE EXCEPTION 'PAYMENT_IMMUTABLE'
      USING ERRCODE = 'P0003',
            DETAIL = 'Only CHECK payment statuses can be updated.';
  END IF;

  IF NEW.id IS DISTINCT FROM OLD.id
     OR NEW.receipt_number IS DISTINCT FROM OLD.receipt_number
     OR NEW.booking_id IS DISTINCT FROM OLD.booking_id
     OR NEW.tx_type IS DISTINCT FROM OLD.tx_type
     OR NEW.amount_millimes IS DISTINCT FROM OLD.amount_millimes
     OR NEW.method IS DISTINCT FROM OLD.method
     OR NEW.check_number IS DISTINCT FROM OLD.check_number
     OR NEW.bank_name IS DISTINCT FROM OLD.bank_name
     OR NEW.check_due_date IS DISTINCT FROM OLD.check_due_date
     OR NEW.payment_date IS DISTINCT FROM OLD.payment_date
     OR NEW.notes IS DISTINCT FROM OLD.notes
     OR NEW.recorded_by IS DISTINCT FROM OLD.recorded_by
     OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
    RAISE EXCEPTION 'PAYMENT_IMMUTABLE'
      USING ERRCODE = 'P0003',
            DETAIL = 'Ledger columns on public.payments are immutable; only check_status may change.';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_payments_immutable ON public.payments;
CREATE TRIGGER trg_payments_immutable
  BEFORE UPDATE ON public.payments
  FOR EACH ROW EXECUTE FUNCTION public.enforce_payment_immutability();

-- 4. Reception CHECK inserts MUST start as 'PENDING'
DROP POLICY IF EXISTS "payments_staff_insert" ON public.payments;
CREATE POLICY "payments_staff_insert" ON public.payments
  FOR INSERT TO authenticated
  WITH CHECK (
    recorded_by = public.current_firebase_uid()
    AND (
      public.current_app_role() = 'admin'
      OR (
        public.current_app_role() = 'reception'
        AND (method <> 'CHECK' OR COALESCE(check_status, 'PENDING') = 'PENDING')
      )
    )
  );

-- 5. Payment & booking lifecycle guard + advisory-locked cleared-only refund cap validation
--    (Covers Step 2 + Step 3: F-bc23032c49, X-d0edba071e, X-af5ef98551, X-edd60dae2a)
CREATE OR REPLACE FUNCTION public.validate_payment_and_refund()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_booking_status text;
  v_existing_net bigint;
  v_resulting_net bigint;
BEGIN
  IF NEW.method = 'CHECK' THEN
    IF NEW.check_status IS NULL THEN
      NEW.check_status := 'PENDING';
    END IF;
    IF TG_OP = 'INSERT'
       AND public.current_app_role() <> 'admin'
       AND NEW.check_status <> 'PENDING' THEN
      RAISE EXCEPTION 'CHEQUE_CLEARANCE_FORBIDDEN'
        USING ERRCODE = 'P0004',
              DETAIL = 'Only administrators may record a cheque with a non-PENDING status.';
    END IF;
  END IF;

  -- Serialize concurrent payment/refund mutations per booking (deterministic order avoids deadlocks)
  IF TG_OP = 'UPDATE' AND OLD.booking_id IS DISTINCT FROM NEW.booking_id THEN
    IF OLD.booking_id::text < NEW.booking_id::text THEN
      PERFORM pg_advisory_xact_lock(hashtext('pay:' || OLD.booking_id::text));
      PERFORM pg_advisory_xact_lock(hashtext('pay:' || NEW.booking_id::text));
    ELSE
      PERFORM pg_advisory_xact_lock(hashtext('pay:' || NEW.booking_id::text));
      PERFORM pg_advisory_xact_lock(hashtext('pay:' || OLD.booking_id::text));
    END IF;
  ELSE
    PERFORM pg_advisory_xact_lock(hashtext('pay:' || NEW.booking_id::text));
  END IF;

  IF TG_OP = 'INSERT' THEN
    SELECT b.status INTO v_booking_status
    FROM public.bookings b
    WHERE b.id = NEW.booking_id;

    IF v_booking_status IS NULL THEN
      RAISE EXCEPTION 'BOOKING_NOT_FOUND'
        USING ERRCODE = 'P0005',
              DETAIL = format('Booking %s does not exist.', NEW.booking_id);
    END IF;

    IF NEW.tx_type = 'PAYMENT' AND v_booking_status NOT IN ('PENDING', 'CONFIRMED') THEN
      RAISE EXCEPTION 'PAYMENT_STATUS_INVALID'
        USING ERRCODE = 'P0006',
              DETAIL = format('Cannot record PAYMENT on booking in status %s.', v_booking_status);
    END IF;

    IF NEW.tx_type = 'REFUND' AND v_booking_status IN ('DRAFT', 'COMPLETED') THEN
      RAISE EXCEPTION 'REFUND_STATUS_INVALID'
        USING ERRCODE = 'P0007',
              DETAIL = format('Cannot record REFUND on booking in status %s.', v_booking_status);
    END IF;
  END IF;

  -- Only cleared funds count (non-CHECK, or CHECK with check_status = 'CLEARED')
  SELECT COALESCE(SUM(
    CASE
      WHEN p.method <> 'CHECK' OR p.check_status = 'CLEARED' THEN
        CASE WHEN p.tx_type = 'PAYMENT' THEN p.amount_millimes::bigint ELSE -p.amount_millimes::bigint END
      ELSE 0::bigint
    END
  ), 0::bigint) INTO v_existing_net
  FROM public.payments p
  WHERE p.booking_id = NEW.booking_id
    AND p.id <> COALESCE(NEW.id, '00000000-0000-0000-0000-000000000000'::uuid);

  IF NEW.tx_type = 'REFUND' AND NEW.amount_millimes::bigint > v_existing_net THEN
    RAISE EXCEPTION 'REFUND_EXCEEDS_PAID'
      USING ERRCODE = 'P0002',
            DETAIL = format('Refund %s exceeds cleared net paid %s', NEW.amount_millimes, v_existing_net);
  END IF;

  IF NEW.method <> 'CHECK' OR NEW.check_status = 'CLEARED' THEN
    IF NEW.tx_type = 'PAYMENT' THEN
      v_resulting_net := v_existing_net + NEW.amount_millimes::bigint;
    ELSE
      v_resulting_net := v_existing_net - NEW.amount_millimes::bigint;
    END IF;
  ELSE
    v_resulting_net := v_existing_net;
  END IF;

  IF v_resulting_net < 0 THEN
    RAISE EXCEPTION 'REFUND_EXCEEDS_PAID'
      USING ERRCODE = 'P0002',
            DETAIL = format('Resulting cleared net paid (%s) would be negative after refund adjustments.', v_resulting_net);
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_payments_validate_refund ON public.payments;
CREATE TRIGGER trg_payments_validate_refund
  BEFORE INSERT OR UPDATE OF booking_id, tx_type, amount_millimes, method, check_status ON public.payments
  FOR EACH ROW EXECUTE FUNCTION public.validate_payment_and_refund();

-- =====================================================================
-- STEP 3 (Part B): Cleared-Only `public.bookings_with_balance` View
-- Findings: F-bc23032c49 (Medium), X-3b95f7fcdb (Medium)
-- =====================================================================

CREATE OR REPLACE VIEW public.bookings_with_balance
WITH (security_invoker = true) AS
SELECT
  b.*,
  COALESCE(p_agg.total_paid_millimes, 0)::bigint AS total_paid_millimes,
  COALESCE(p_agg.pending_checks_millimes, 0)::bigint AS pending_checks_millimes,
  GREATEST(0::bigint, b.total_price_millimes::bigint - COALESCE(p_agg.total_paid_millimes, 0)::bigint) AS balance_due_millimes
FROM public.bookings b
LEFT JOIN (
  SELECT
    p.booking_id,
    SUM(
      CASE
        WHEN (p.method <> 'CHECK' OR p.check_status = 'CLEARED') AND p.tx_type = 'PAYMENT'
          THEN p.amount_millimes::bigint
        WHEN (p.method <> 'CHECK' OR p.check_status = 'CLEARED') AND p.tx_type = 'REFUND'
          THEN -p.amount_millimes::bigint
        ELSE 0::bigint
      END
    ) AS total_paid_millimes,
    SUM(
      CASE
        WHEN p.tx_type = 'PAYMENT' AND p.method = 'CHECK' AND p.check_status = 'PENDING'
          THEN p.amount_millimes::bigint
        ELSE 0::bigint
      END
    ) AS pending_checks_millimes
  FROM public.payments p
  GROUP BY p.booking_id
) p_agg ON p_agg.booking_id = b.id;

-- =====================================================================
-- STEP 4 (Part C): Close `public.audit_logs` Forgery & Audit Extras
-- Findings: F-e9e1b6e00f (Medium)
-- =====================================================================

DROP POLICY IF EXISTS "audit_logs_staff_insert" ON public.audit_logs;
REVOKE INSERT, UPDATE, DELETE ON public.audit_logs FROM authenticated;

DROP TRIGGER IF EXISTS trg_audit_booking_extras ON public.booking_extras;
CREATE TRIGGER trg_audit_booking_extras
  AFTER INSERT OR UPDATE OR DELETE ON public.booking_extras
  FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();

-- =====================================================================
-- STEP 5 (Part D): Booking Pricing Integrity, Lifecycle, Archived Halls
--                  & `public.booking_extras` Synchronization/Guards
-- Findings: F-2262e0197d (Medium), F-dc72fd96b6 (Medium),
--           X-b1aa5ba70e (Medium), X-a86223ed0b (Medium),
--           F-09fb531ffc (Medium), X-afe55584d7 (Low)
-- =====================================================================

-- 1. Server-side booking pricing helper (matches src/utils/pricing.ts exactly:
--    HOLIDAY > HIGH_SEASON > WEEKEND (Fri/Sat) > NORMAL)
CREATE OR REPLACE FUNCTION public.compute_hall_tier_and_price(
  p_hall_id uuid,
  p_event_date date,
  p_time_slot text,
  OUT applied_tier text,
  OUT base_price_millimes integer
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_month integer := EXTRACT(MONTH FROM p_event_date)::integer;
  v_day integer := EXTRACT(DAY FROM p_event_date)::integer;
  v_month_day text := to_char(p_event_date, 'MM-DD');
  v_dow integer := EXTRACT(DOW FROM p_event_date)::integer; -- 0=Sun, 5=Fri, 6=Sat
  v_is_holiday boolean;
  v_is_high_season boolean;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM public.holidays h
    WHERE (h.is_recurring = true AND h.month_day = v_month_day)
       OR (h.is_recurring = false AND h.holiday_date = p_event_date)
  ) INTO v_is_holiday;

  IF v_is_holiday THEN
    applied_tier := 'HOLIDAY';
  ELSE
    SELECT EXISTS (
      SELECT 1 FROM public.seasons s
      WHERE s.is_active = true
        AND (
          (s.start_month = s.end_month AND v_month = s.start_month AND v_day BETWEEN s.start_day AND s.end_day)
          OR (s.start_month < s.end_month AND (
            (v_month > s.start_month AND v_month < s.end_month)
            OR (v_month = s.start_month AND v_day >= s.start_day)
            OR (v_month = s.end_month AND v_day <= s.end_day)
          ))
          OR (s.start_month > s.end_month AND (
            (v_month > s.start_month OR v_month < s.end_month)
            OR (v_month = s.start_month AND v_day >= s.start_day)
            OR (v_month = s.end_month AND v_day <= s.end_day)
          ))
        )
    ) INTO v_is_high_season;

    IF v_is_high_season THEN
      applied_tier := 'HIGH_SEASON';
    ELSIF v_dow IN (5, 6) THEN
      applied_tier := 'WEEKEND';
    ELSE
      applied_tier := 'NORMAL';
    END IF;
  END IF;

  SELECT rc.price_millimes INTO base_price_millimes
  FROM public.hall_rate_cards rc
  WHERE rc.hall_id = p_hall_id
    AND rc.tier = applied_tier
    AND rc.time_slot = p_time_slot;

  IF base_price_millimes IS NULL THEN
    SELECT rc.price_millimes INTO base_price_millimes
    FROM public.hall_rate_cards rc
    WHERE rc.hall_id = p_hall_id
      AND rc.tier = 'NORMAL'
      AND rc.time_slot = p_time_slot;
  END IF;

  base_price_millimes := COALESCE(base_price_millimes, 0);
END;
$$;

REVOKE ALL ON FUNCTION public.compute_hall_tier_and_price(uuid, date, text) FROM anon, public;
GRANT EXECUTE ON FUNCTION public.compute_hall_tier_and_price(uuid, date, text) TO authenticated;

-- 2. Bookings BEFORE INSERT/UPDATE trigger:
--    - Active hall enforcement (blocks archived halls on create or reassignment)
--    - Terminal status lock & valid state transitions for non-admins
--    - Server-side recomputation of applied_tier, base_price_millimes, extras_total_millimes, total_price_millimes
--    - Prevent lowering total_price_millimes below cleared paid funds
CREATE OR REPLACE FUNCTION public.enforce_booking_rules()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_role text := public.current_app_role();
  v_is_syncing boolean := COALESCE(current_setting('dar_el_fete.syncing_extras', true), '') = 'on';
  v_hall_active boolean;
  v_tier text;
  v_base integer;
  v_cleared_paid bigint;
BEGIN
  -- Internal sync triggered by booking_extras AFTER trigger only updates totals
  IF v_is_syncing AND pg_trigger_depth() > 1 THEN
    RETURN NEW;
  END IF;

  -- Active hall guard on creation or hall reassignment
  IF TG_OP = 'INSERT' OR NEW.hall_id IS DISTINCT FROM OLD.hall_id THEN
    SELECT h.is_active INTO v_hall_active
    FROM public.halls h
    WHERE h.id = NEW.hall_id;

    IF COALESCE(v_hall_active, false) = false THEN
      RAISE EXCEPTION 'HALL_ARCHIVED'
        USING ERRCODE = 'P0008',
              DETAIL = format('Hall %s is archived or does not exist.', NEW.hall_id);
    END IF;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    -- Terminal contracts are immutable for non-admins
    IF v_role <> 'admin' AND OLD.status IN ('COMPLETED', 'CANCELLED') THEN
      RAISE EXCEPTION 'BOOKING_TERMINAL_LOCKED'
        USING ERRCODE = 'P0009',
              DETAIL = format('Booking in status %s cannot be modified by %s.', OLD.status, v_role);
    END IF;

    -- Explicit status transition check for non-admins
    IF v_role <> 'admin' AND NEW.status IS DISTINCT FROM OLD.status THEN
      IF NOT (
        (OLD.status = 'DRAFT' AND NEW.status IN ('PENDING', 'CONFIRMED', 'CANCELLED'))
        OR (OLD.status = 'PENDING' AND NEW.status IN ('CONFIRMED', 'COMPLETED', 'CANCELLED'))
        OR (OLD.status = 'CONFIRMED' AND NEW.status IN ('COMPLETED', 'CANCELLED'))
      ) THEN
        RAISE EXCEPTION 'BOOKING_STATUS_TRANSITION_INVALID'
          USING ERRCODE = 'P0010',
                DETAIL = format('Invalid status transition from %s to %s.', OLD.status, NEW.status);
      END IF;
    END IF;
  END IF;

  -- Recompute authoritative tier & base price server-side from admin-only rate cards/seasons/holidays
  -- (On UPDATE, recompute whenever hall/date/slot changes OR always for non-admins)
  IF TG_OP = 'INSERT'
     OR v_role <> 'admin'
     OR NEW.hall_id IS DISTINCT FROM OLD.hall_id
     OR NEW.event_date IS DISTINCT FROM OLD.event_date
     OR NEW.time_slot IS DISTINCT FROM OLD.time_slot THEN
    SELECT c.applied_tier, c.base_price_millimes
    INTO v_tier, v_base
    FROM public.compute_hall_tier_and_price(NEW.hall_id, NEW.event_date, NEW.time_slot) c;

    NEW.applied_tier := v_tier;
    NEW.base_price_millimes := v_base;
  END IF;

  -- Extras total is strictly derived from public.booking_extras (never trusted from client)
  IF TG_OP = 'INSERT' THEN
    NEW.extras_total_millimes := 0;
  ELSE
    SELECT COALESCE(SUM(e.quantity::bigint * e.unit_price_millimes::bigint), 0)::integer
    INTO NEW.extras_total_millimes
    FROM public.booking_extras e
    WHERE e.booking_id = NEW.id;
  END IF;

  NEW.total_price_millimes := GREATEST(
    0,
    NEW.base_price_millimes + NEW.extras_total_millimes - NEW.discount_millimes
  );

  -- Prevent lowering total_price_millimes below already-cleared paid amounts on active contracts
  IF TG_OP = 'UPDATE'
     AND NEW.status <> 'CANCELLED'
     AND NEW.total_price_millimes < OLD.total_price_millimes THEN
    SELECT COALESCE(SUM(
      CASE
        WHEN (p.method <> 'CHECK' OR p.check_status = 'CLEARED') AND p.tx_type = 'PAYMENT'
          THEN p.amount_millimes::bigint
        WHEN (p.method <> 'CHECK' OR p.check_status = 'CLEARED') AND p.tx_type = 'REFUND'
          THEN -p.amount_millimes::bigint
        ELSE 0::bigint
      END
    ), 0::bigint) INTO v_cleared_paid
    FROM public.payments p
    WHERE p.booking_id = NEW.id;

    IF NEW.total_price_millimes::bigint < v_cleared_paid THEN
      RAISE EXCEPTION 'BOOKING_TOTAL_BELOW_PAID'
        USING ERRCODE = 'P0011',
              DETAIL = format('Total %s cannot be below cleared net paid %s.', NEW.total_price_millimes, v_cleared_paid);
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_bookings_enforce_rules ON public.bookings;
CREATE TRIGGER trg_bookings_enforce_rules
  BEFORE INSERT OR UPDATE ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION public.enforce_booking_rules();

-- 3. `booking_extras` BEFORE trigger: lock terminal contracts & forbid reassigning booking_id
CREATE OR REPLACE FUNCTION public.guard_booking_extras()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_role text := public.current_app_role();
  v_target_booking_id uuid := CASE WHEN TG_OP = 'DELETE' THEN OLD.booking_id ELSE NEW.booking_id END;
  v_parent_status text;
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.booking_id IS DISTINCT FROM OLD.booking_id THEN
    RAISE EXCEPTION 'EXTRA_BOOKING_IMMUTABLE'
      USING ERRCODE = 'P0012',
            DETAIL = 'Cannot move a booking_extras row to a different booking.';
  END IF;

  SELECT b.status INTO v_parent_status
  FROM public.bookings b
  WHERE b.id = v_target_booking_id;

  IF v_role <> 'admin' AND v_parent_status IN ('COMPLETED', 'CANCELLED') THEN
    RAISE EXCEPTION 'BOOKING_TERMINAL_LOCKED'
      USING ERRCODE = 'P0009',
            DETAIL = format('Cannot modify extras on booking in status %s.', v_parent_status);
  END IF;

  RETURN CASE WHEN TG_OP = 'DELETE' THEN OLD ELSE NEW END;
END;
$$;

DROP TRIGGER IF EXISTS trg_booking_extras_guard ON public.booking_extras;
CREATE TRIGGER trg_booking_extras_guard
  BEFORE INSERT OR UPDATE OR DELETE ON public.booking_extras
  FOR EACH ROW EXECUTE FUNCTION public.guard_booking_extras();

-- 4. `booking_extras` AFTER trigger: always keep bookings.extras_total_millimes & total_price_millimes in sync
CREATE OR REPLACE FUNCTION public.sync_booking_extras_total()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_booking_id uuid := CASE WHEN TG_OP = 'DELETE' THEN OLD.booking_id ELSE NEW.booking_id END;
  v_extras_total integer;
BEGIN
  SELECT COALESCE(SUM(e.quantity::bigint * e.unit_price_millimes::bigint), 0)::integer
  INTO v_extras_total
  FROM public.booking_extras e
  WHERE e.booking_id = v_booking_id;

  PERFORM set_config('dar_el_fete.syncing_extras', 'on', true);

  UPDATE public.bookings b
  SET extras_total_millimes = v_extras_total,
      total_price_millimes = GREATEST(0, b.base_price_millimes + v_extras_total - b.discount_millimes)
  WHERE b.id = v_booking_id;

  PERFORM set_config('dar_el_fete.syncing_extras', 'off', true);

  RETURN NULL;
EXCEPTION WHEN OTHERS THEN
  PERFORM set_config('dar_el_fete.syncing_extras', 'off', true);
  RAISE;
END;
$$;

DROP TRIGGER IF EXISTS trg_booking_extras_sync_total ON public.booking_extras;
CREATE TRIGGER trg_booking_extras_sync_total
  AFTER INSERT OR UPDATE OR DELETE ON public.booking_extras
  FOR EACH ROW EXECUTE FUNCTION public.sync_booking_extras_total();

-- =====================================================================
-- STEP 6 (Part E): Sequential References, Attribution Locks
--                  & `public.staff_profiles` Self-Update Lock
-- Findings: F-3f5d83ea40 (Low), F-522652e5c8 (Low), F-5c867b0fca (Low),
--           X-7114dc5282 (Low), X-bf3c50e0b1 (Low)
-- =====================================================================

-- 1. Unconditional sequential booking reference on INSERT & immutable on UPDATE
CREATE OR REPLACE FUNCTION public.assign_booking_reference()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_prefix text;
  v_year text;
  v_seq bigint;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF NEW.reference_code IS DISTINCT FROM OLD.reference_code THEN
      RAISE EXCEPTION 'REFERENCE_IMMUTABLE'
        USING ERRCODE = 'P0013',
              DETAIL = 'Booking reference_code cannot be modified after creation.';
    END IF;
    RETURN NEW;
  END IF;

  SELECT COALESCE(contract_prefix, 'CTR') INTO v_prefix
  FROM public.venue_settings WHERE id = 1;
  v_prefix := COALESCE(v_prefix, 'CTR');
  v_year := to_char(COALESCE(NEW.event_date, CURRENT_DATE), 'YYYY');
  v_seq := nextval('public.booking_ref_seq');
  NEW.reference_code := format('%s-%s-%s', v_prefix, v_year, lpad(v_seq::text, 4, '0'));
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_bookings_assign_ref ON public.bookings;
CREATE TRIGGER trg_bookings_assign_ref
  BEFORE INSERT OR UPDATE ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION public.assign_booking_reference();

-- 2. Unconditional sequential receipt number on INSERT & immutable on UPDATE
CREATE OR REPLACE FUNCTION public.assign_receipt_number()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_prefix text;
  v_year text;
  v_seq bigint;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF NEW.receipt_number IS DISTINCT FROM OLD.receipt_number THEN
      RAISE EXCEPTION 'RECEIPT_IMMUTABLE'
        USING ERRCODE = 'P0013',
              DETAIL = 'Payment receipt_number cannot be modified after creation.';
    END IF;
    RETURN NEW;
  END IF;

  SELECT COALESCE(receipt_prefix, 'REC') INTO v_prefix
  FROM public.venue_settings WHERE id = 1;
  v_prefix := COALESCE(v_prefix, 'REC');
  v_year := to_char(COALESCE(NEW.payment_date, CURRENT_DATE), 'YYYY');
  v_seq := nextval('public.receipt_ref_seq');
  NEW.receipt_number := format('%s-%s-%s', v_prefix, v_year, lpad(v_seq::text, 4, '0'));
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_payments_assign_receipt ON public.payments;
CREATE TRIGGER trg_payments_assign_receipt
  BEFORE INSERT OR UPDATE ON public.payments
  FOR EACH ROW EXECUTE FUNCTION public.assign_receipt_number();

-- 3. Attribution & timestamp enforcement on `clients`, `bookings`, and `payments`
CREATE OR REPLACE FUNCTION public.enforce_clients_attribution()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    NEW.created_at := now();
    IF public.current_firebase_uid() IS NOT NULL THEN
      NEW.created_by := public.current_firebase_uid();
    END IF;
  ELSE
    NEW.created_at := OLD.created_at;
    NEW.created_by := OLD.created_by;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_clients_attribution ON public.clients;
CREATE TRIGGER trg_clients_attribution
  BEFORE INSERT OR UPDATE ON public.clients
  FOR EACH ROW EXECUTE FUNCTION public.enforce_clients_attribution();

CREATE OR REPLACE FUNCTION public.enforce_bookings_attribution()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    NEW.created_at := now();
    NEW.updated_at := now();
    NEW.updated_by := NULL;
    IF public.current_firebase_uid() IS NOT NULL THEN
      NEW.created_by := public.current_firebase_uid();
    END IF;
  ELSE
    NEW.created_at := OLD.created_at;
    NEW.created_by := OLD.created_by;
    NEW.updated_at := now();
    IF public.current_firebase_uid() IS NOT NULL THEN
      NEW.updated_by := public.current_firebase_uid();
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_bookings_attribution ON public.bookings;
CREATE TRIGGER trg_bookings_attribution
  BEFORE INSERT OR UPDATE ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION public.enforce_bookings_attribution();

CREATE OR REPLACE FUNCTION public.enforce_payments_attribution()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    NEW.created_at := now();
    IF public.current_firebase_uid() IS NOT NULL THEN
      NEW.recorded_by := public.current_firebase_uid();
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_payments_attribution ON public.payments;
CREATE TRIGGER trg_payments_attribution
  BEFORE INSERT ON public.payments
  FOR EACH ROW EXECUTE FUNCTION public.enforce_payments_attribution();

-- 4. Lock non-admin `staff_profiles` self-updates strictly to `preferred_lang`
CREATE OR REPLACE FUNCTION public.enforce_staff_profile_self_update()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF public.current_app_role() IS DISTINCT FROM 'admin' THEN
    IF NEW.firebase_uid IS DISTINCT FROM OLD.firebase_uid
       OR NEW.full_name IS DISTINCT FROM OLD.full_name
       OR NEW.email IS DISTINCT FROM OLD.email
       OR NEW.app_role IS DISTINCT FROM OLD.app_role
       OR NEW.is_active IS DISTINCT FROM OLD.is_active
       OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
      RAISE EXCEPTION 'STAFF_PROFILE_FIELDS_LOCKED'
        USING ERRCODE = 'P0014',
              DETAIL = 'Non-admin staff may only update their own preferred_lang.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_staff_profiles_self_update ON public.staff_profiles;
CREATE TRIGGER trg_staff_profiles_self_update
  BEFORE UPDATE ON public.staff_profiles
  FOR EACH ROW EXECUTE FUNCTION public.enforce_staff_profile_self_update();

COMMIT;
