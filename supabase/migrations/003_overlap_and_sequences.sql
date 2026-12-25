-- 003_overlap_and_sequences.sql
-- Atomic double-booking overlap protection, refund cap validation,
-- sequential business references (CTR-YYYY-XXXX / REC-YYYY-XXXX), and timestamps.

-- Sequences for sequential human-readable business codes
CREATE SEQUENCE IF NOT EXISTS public.booking_ref_seq START WITH 1 INCREMENT BY 1;
CREATE SEQUENCE IF NOT EXISTS public.receipt_ref_seq START WITH 1 INCREMENT BY 1;

-- Updated-at maintenance helper
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_venue_settings_updated_at ON public.venue_settings;
CREATE TRIGGER trg_venue_settings_updated_at
  BEFORE UPDATE ON public.venue_settings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_bookings_updated_at ON public.bookings;
CREATE TRIGGER trg_bookings_updated_at
  BEFORE UPDATE ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Sequential Booking Reference Code (e.g., CTR-2026-0001)
CREATE OR REPLACE FUNCTION public.assign_booking_reference()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  v_prefix text;
  v_year text;
  v_seq bigint;
BEGIN
  IF NEW.reference_code IS NULL OR btrim(NEW.reference_code) = '' THEN
    SELECT COALESCE(contract_prefix, 'CTR') INTO v_prefix
    FROM public.venue_settings WHERE id = 1;
    v_prefix := COALESCE(v_prefix, 'CTR');
    v_year := to_char(COALESCE(NEW.event_date, CURRENT_DATE), 'YYYY');
    v_seq := nextval('public.booking_ref_seq');
    NEW.reference_code := format('%s-%s-%s', v_prefix, v_year, lpad(v_seq::text, 4, '0'));
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_bookings_assign_ref ON public.bookings;
CREATE TRIGGER trg_bookings_assign_ref
  BEFORE INSERT ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION public.assign_booking_reference();

-- Sequential Receipt Reference Code (e.g., REC-2026-0001)
CREATE OR REPLACE FUNCTION public.assign_receipt_number()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  v_prefix text;
  v_year text;
  v_seq bigint;
BEGIN
  IF NEW.receipt_number IS NULL OR btrim(NEW.receipt_number) = '' THEN
    SELECT COALESCE(receipt_prefix, 'REC') INTO v_prefix
    FROM public.venue_settings WHERE id = 1;
    v_prefix := COALESCE(v_prefix, 'REC');
    v_year := to_char(COALESCE(NEW.payment_date, CURRENT_DATE), 'YYYY');
    v_seq := nextval('public.receipt_ref_seq');
    NEW.receipt_number := format('%s-%s-%s', v_prefix, v_year, lpad(v_seq::text, 4, '0'));
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_payments_assign_receipt ON public.payments;
CREATE TRIGGER trg_payments_assign_receipt
  BEFORE INSERT ON public.payments
  FOR EACH ROW EXECUTE FUNCTION public.assign_receipt_number();

-- Atomic Slot-Overlap Guard (prevents double-bookings across concurrent sessions)
-- FULL_DAY conflicts with DAY, NIGHT, and FULL_DAY.
-- DAY conflicts with DAY and FULL_DAY.
-- NIGHT conflicts with NIGHT and FULL_DAY.
CREATE OR REPLACE FUNCTION public.prevent_booking_overlap()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.status = 'CANCELLED' THEN
    RETURN NEW;
  END IF;

  -- Serialize concurrent inserts/updates for the exact same (hall, date)
  PERFORM pg_advisory_xact_lock(hashtext(NEW.hall_id::text || ':' || NEW.event_date::text));

  IF EXISTS (
    SELECT 1
    FROM public.bookings b
    WHERE b.id <> COALESCE(NEW.id, '00000000-0000-0000-0000-000000000000'::uuid)
      AND b.hall_id = NEW.hall_id
      AND b.event_date = NEW.event_date
      AND b.status <> 'CANCELLED'
      AND (
        NEW.time_slot = 'FULL_DAY'
        OR b.time_slot = 'FULL_DAY'
        OR NEW.time_slot = b.time_slot
      )
  ) THEN
    RAISE EXCEPTION 'BOOKING_SLOT_CONFLICT'
      USING ERRCODE = 'P0001',
            DETAIL = format('Hall %s already booked on %s overlapping %s', NEW.hall_id, NEW.event_date, NEW.time_slot);
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_bookings_prevent_overlap ON public.bookings;
CREATE TRIGGER trg_bookings_prevent_overlap
  BEFORE INSERT OR UPDATE OF hall_id, event_date, time_slot, status ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION public.prevent_booking_overlap();

-- Default check_status handling + Refund Cap Guard
CREATE OR REPLACE FUNCTION public.validate_payment_and_refund()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  v_net_paid bigint;
BEGIN
  IF NEW.method = 'CHECK' AND NEW.check_status IS NULL THEN
    NEW.check_status := 'PENDING';
  END IF;

  IF NEW.tx_type = 'REFUND' THEN
    SELECT COALESCE(SUM(
      CASE
        WHEN p.tx_type = 'PAYMENT' AND COALESCE(p.check_status, 'CLEARED') <> 'BOUNCED' THEN p.amount_millimes
        WHEN p.tx_type = 'REFUND' THEN -p.amount_millimes
        ELSE 0
      END
    ), 0) INTO v_net_paid
    FROM public.payments p
    WHERE p.booking_id = NEW.booking_id
      AND p.id <> COALESCE(NEW.id, '00000000-0000-0000-0000-000000000000'::uuid);

    IF NEW.amount_millimes > v_net_paid THEN
      RAISE EXCEPTION 'REFUND_EXCEEDS_PAID'
        USING ERRCODE = 'P0002',
              DETAIL = format('Refund %s exceeds net paid %s', NEW.amount_millimes, v_net_paid);
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_payments_validate_refund ON public.payments;
CREATE TRIGGER trg_payments_validate_refund
  BEFORE INSERT OR UPDATE OF tx_type, amount_millimes, method, check_status ON public.payments
  FOR EACH ROW EXECUTE FUNCTION public.validate_payment_and_refund();

-- Generic Audit Trail Trigger for financial & configuration mutations
CREATE OR REPLACE FUNCTION public.log_audit_event()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_actor text;
  v_entity_id text;
BEGIN
  v_actor := COALESCE(auth.jwt() ->> 'sub', 'system');
  IF TG_OP = 'DELETE' THEN
    v_entity_id := COALESCE(OLD.id::text, 'unknown');
    INSERT INTO public.audit_logs (actor_uid, entity_type, entity_id, action, payload)
    VALUES (v_actor, TG_TABLE_NAME, v_entity_id, TG_OP, to_jsonb(OLD));
    RETURN OLD;
  ELSE
    v_entity_id := COALESCE(NEW.id::text, 'unknown');
    INSERT INTO public.audit_logs (actor_uid, entity_type, entity_id, action, payload)
    VALUES (v_actor, TG_TABLE_NAME, v_entity_id, TG_OP, to_jsonb(NEW));
    RETURN NEW;
  END IF;
END;
$$;

DROP TRIGGER IF EXISTS trg_audit_bookings ON public.bookings;
CREATE TRIGGER trg_audit_bookings
  AFTER INSERT OR UPDATE OR DELETE ON public.bookings
  FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();

DROP TRIGGER IF EXISTS trg_audit_payments ON public.payments;
CREATE TRIGGER trg_audit_payments
  AFTER INSERT OR UPDATE ON public.payments
  FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();

DROP TRIGGER IF EXISTS trg_audit_rate_cards ON public.hall_rate_cards;
CREATE TRIGGER trg_audit_rate_cards
  AFTER INSERT OR UPDATE OR DELETE ON public.hall_rate_cards
  FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();

DROP TRIGGER IF EXISTS trg_audit_venue_settings ON public.venue_settings;
CREATE TRIGGER trg_audit_venue_settings
  AFTER UPDATE ON public.venue_settings
  FOR EACH ROW EXECUTE FUNCTION public.log_audit_event();

-- Keep sequence grants restricted to authenticated only
GRANT USAGE, SELECT ON SEQUENCE public.booking_ref_seq TO authenticated;
GRANT USAGE, SELECT ON SEQUENCE public.receipt_ref_seq TO authenticated;
