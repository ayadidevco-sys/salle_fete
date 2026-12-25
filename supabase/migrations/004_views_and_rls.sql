-- 004_views_and_rls.sql
-- Identity helpers, derived bookings_with_balance view (security_invoker = true),
-- strict TO authenticated RLS across all 14 tables, and private Storage RLS.
-- CRITICAL: Never use auth.uid() — Firebase UIDs are `text` (auth.jwt()->>'sub').

-- 1. Firebase JWT Identity Helpers
CREATE OR REPLACE FUNCTION public.current_firebase_uid()
RETURNS text
LANGUAGE sql
STABLE
AS $$
  SELECT auth.jwt() ->> 'sub';
$$;

CREATE OR REPLACE FUNCTION public.is_active_staff()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.staff_profiles sp
    WHERE sp.firebase_uid = (auth.jwt() ->> 'sub')
      AND sp.is_active = true
  );
$$;

CREATE OR REPLACE FUNCTION public.current_app_role()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT sp.app_role
  FROM public.staff_profiles sp
  WHERE sp.firebase_uid = (auth.jwt() ->> 'sub')
    AND sp.is_active = true
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.current_firebase_uid() FROM anon, public;
REVOKE ALL ON FUNCTION public.is_active_staff() FROM anon, public;
REVOKE ALL ON FUNCTION public.current_app_role() FROM anon, public;

GRANT EXECUTE ON FUNCTION public.current_firebase_uid() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_active_staff() TO authenticated;
GRANT EXECUTE ON FUNCTION public.current_app_role() TO authenticated;

-- 2. Derived Balances View (Single Source of Truth — inherits caller RLS)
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
        WHEN p.tx_type = 'PAYMENT' AND COALESCE(p.check_status, 'CLEARED') <> 'BOUNCED' THEN p.amount_millimes::bigint
        WHEN p.tx_type = 'REFUND' THEN -p.amount_millimes::bigint
        ELSE 0::bigint
      END
    ) AS total_paid_millimes,
    SUM(
      CASE
        WHEN p.tx_type = 'PAYMENT' AND p.method = 'CHECK' AND p.check_status = 'PENDING' THEN p.amount_millimes::bigint
        ELSE 0::bigint
      END
    ) AS pending_checks_millimes
  FROM public.payments p
  GROUP BY p.booking_id
) p_agg ON p_agg.booking_id = b.id;

-- 3. Grant Table Privileges ONLY to `authenticated` (never `anon`)
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
REVOKE DELETE ON public.payments FROM authenticated;

-- 4. Enable Row Level Security on EVERY table
ALTER TABLE public.staff_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.venue_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.halls ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.amenities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hall_amenities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hall_rate_cards ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.seasons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.holidays ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.booking_extras ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- =====================================================================
-- 5. RLS Policies (TO authenticated ONLY — ZERO anon/public policies)
-- =====================================================================

-- staff_profiles
CREATE POLICY "staff_profiles_select" ON public.staff_profiles
  FOR SELECT TO authenticated
  USING (
    public.current_app_role() = 'admin'
    OR firebase_uid = public.current_firebase_uid()
  );

CREATE POLICY "staff_profiles_admin_insert" ON public.staff_profiles
  FOR INSERT TO authenticated
  WITH CHECK (public.current_app_role() = 'admin');

CREATE POLICY "staff_profiles_update" ON public.staff_profiles
  FOR UPDATE TO authenticated
  USING (
    public.current_app_role() = 'admin'
    OR (firebase_uid = public.current_firebase_uid() AND is_active = true)
  )
  WITH CHECK (
    public.current_app_role() = 'admin'
    OR (
      firebase_uid = public.current_firebase_uid()
      AND app_role = public.current_app_role()
      AND is_active = true
    )
  );

-- venue_settings
CREATE POLICY "venue_settings_select" ON public.venue_settings
  FOR SELECT TO authenticated
  USING (public.is_active_staff());

CREATE POLICY "venue_settings_admin_insert" ON public.venue_settings
  FOR INSERT TO authenticated
  WITH CHECK (public.current_app_role() = 'admin');

CREATE POLICY "venue_settings_admin_update" ON public.venue_settings
  FOR UPDATE TO authenticated
  USING (public.current_app_role() = 'admin')
  WITH CHECK (public.current_app_role() = 'admin');

-- halls
CREATE POLICY "halls_select" ON public.halls
  FOR SELECT TO authenticated USING (public.is_active_staff());
CREATE POLICY "halls_admin_write" ON public.halls
  FOR ALL TO authenticated
  USING (public.current_app_role() = 'admin')
  WITH CHECK (public.current_app_role() = 'admin');

-- amenities
CREATE POLICY "amenities_select" ON public.amenities
  FOR SELECT TO authenticated USING (public.is_active_staff());
CREATE POLICY "amenities_admin_write" ON public.amenities
  FOR ALL TO authenticated
  USING (public.current_app_role() = 'admin')
  WITH CHECK (public.current_app_role() = 'admin');

-- hall_amenities
CREATE POLICY "hall_amenities_select" ON public.hall_amenities
  FOR SELECT TO authenticated USING (public.is_active_staff());
CREATE POLICY "hall_amenities_admin_write" ON public.hall_amenities
  FOR ALL TO authenticated
  USING (public.current_app_role() = 'admin')
  WITH CHECK (public.current_app_role() = 'admin');

-- hall_rate_cards
CREATE POLICY "hall_rate_cards_select" ON public.hall_rate_cards
  FOR SELECT TO authenticated USING (public.is_active_staff());
CREATE POLICY "hall_rate_cards_admin_write" ON public.hall_rate_cards
  FOR ALL TO authenticated
  USING (public.current_app_role() = 'admin')
  WITH CHECK (public.current_app_role() = 'admin');

-- seasons
CREATE POLICY "seasons_select" ON public.seasons
  FOR SELECT TO authenticated USING (public.is_active_staff());
CREATE POLICY "seasons_admin_write" ON public.seasons
  FOR ALL TO authenticated
  USING (public.current_app_role() = 'admin')
  WITH CHECK (public.current_app_role() = 'admin');

-- holidays
CREATE POLICY "holidays_select" ON public.holidays
  FOR SELECT TO authenticated USING (public.is_active_staff());
CREATE POLICY "holidays_admin_write" ON public.holidays
  FOR ALL TO authenticated
  USING (public.current_app_role() = 'admin')
  WITH CHECK (public.current_app_role() = 'admin');

-- clients
CREATE POLICY "clients_select" ON public.clients
  FOR SELECT TO authenticated USING (public.is_active_staff());
CREATE POLICY "clients_staff_insert" ON public.clients
  FOR INSERT TO authenticated
  WITH CHECK (
    public.current_app_role() IN ('admin', 'reception')
    AND created_by = public.current_firebase_uid()
  );
CREATE POLICY "clients_staff_update" ON public.clients
  FOR UPDATE TO authenticated
  USING (public.current_app_role() IN ('admin', 'reception'))
  WITH CHECK (public.current_app_role() IN ('admin', 'reception'));
CREATE POLICY "clients_admin_delete" ON public.clients
  FOR DELETE TO authenticated
  USING (public.current_app_role() = 'admin');

-- bookings
CREATE POLICY "bookings_select" ON public.bookings
  FOR SELECT TO authenticated USING (public.is_active_staff());
CREATE POLICY "bookings_staff_insert" ON public.bookings
  FOR INSERT TO authenticated
  WITH CHECK (
    public.current_app_role() IN ('admin', 'reception')
    AND created_by = public.current_firebase_uid()
  );
CREATE POLICY "bookings_staff_update" ON public.bookings
  FOR UPDATE TO authenticated
  USING (public.current_app_role() IN ('admin', 'reception'))
  WITH CHECK (public.current_app_role() IN ('admin', 'reception'));
CREATE POLICY "bookings_admin_delete" ON public.bookings
  FOR DELETE TO authenticated
  USING (public.current_app_role() = 'admin');

-- booking_extras
CREATE POLICY "booking_extras_select" ON public.booking_extras
  FOR SELECT TO authenticated USING (public.is_active_staff());
CREATE POLICY "booking_extras_staff_insert" ON public.booking_extras
  FOR INSERT TO authenticated
  WITH CHECK (public.current_app_role() IN ('admin', 'reception'));
CREATE POLICY "booking_extras_staff_update" ON public.booking_extras
  FOR UPDATE TO authenticated
  USING (public.current_app_role() IN ('admin', 'reception'))
  WITH CHECK (public.current_app_role() IN ('admin', 'reception'));
CREATE POLICY "booking_extras_staff_delete" ON public.booking_extras
  FOR DELETE TO authenticated
  USING (public.current_app_role() IN ('admin', 'reception'));

-- payments (immutable ledger: NO delete policy)
CREATE POLICY "payments_select" ON public.payments
  FOR SELECT TO authenticated USING (public.is_active_staff());
CREATE POLICY "payments_staff_insert" ON public.payments
  FOR INSERT TO authenticated
  WITH CHECK (
    public.current_app_role() IN ('admin', 'reception')
    AND recorded_by = public.current_firebase_uid()
  );
CREATE POLICY "payments_staff_update" ON public.payments
  FOR UPDATE TO authenticated
  USING (public.current_app_role() IN ('admin', 'reception'))
  WITH CHECK (public.current_app_role() IN ('admin', 'reception'));

-- expenses
CREATE POLICY "expenses_select" ON public.expenses
  FOR SELECT TO authenticated USING (public.is_active_staff());
CREATE POLICY "expenses_admin_insert" ON public.expenses
  FOR INSERT TO authenticated
  WITH CHECK (
    public.current_app_role() = 'admin'
    AND recorded_by = public.current_firebase_uid()
  );
CREATE POLICY "expenses_admin_update" ON public.expenses
  FOR UPDATE TO authenticated
  USING (public.current_app_role() = 'admin')
  WITH CHECK (public.current_app_role() = 'admin');
CREATE POLICY "expenses_admin_delete" ON public.expenses
  FOR DELETE TO authenticated
  USING (public.current_app_role() = 'admin');

-- audit_logs
CREATE POLICY "audit_logs_admin_select" ON public.audit_logs
  FOR SELECT TO authenticated
  USING (public.current_app_role() = 'admin');
CREATE POLICY "audit_logs_staff_insert" ON public.audit_logs
  FOR INSERT TO authenticated
  WITH CHECK (
    public.current_app_role() IN ('admin', 'reception')
    AND actor_uid = public.current_firebase_uid()
  );

-- =====================================================================
-- 6. Private Storage Bucket (`expense-receipts`, ZERO anon access)
-- =====================================================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'expense-receipts',
  'expense-receipts',
  false,
  5242880,
  ARRAY['application/pdf', 'image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "expense_receipts_select" ON storage.objects
  FOR SELECT TO authenticated
  USING (bucket_id = 'expense-receipts' AND public.is_active_staff());

CREATE POLICY "expense_receipts_admin_insert" ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'expense-receipts' AND public.current_app_role() = 'admin');

CREATE POLICY "expense_receipts_admin_delete" ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'expense-receipts' AND public.current_app_role() = 'admin');
