-- 006_venue_settings_insert_policy.sql
-- Allows admins to insert/upsert the singleton row (id = 1) in public.venue_settings.
-- Required because PostgreSQL evaluates INSERT WITH CHECK policies during UPSERT.

DROP POLICY IF EXISTS "venue_settings_admin_insert" ON public.venue_settings;

CREATE POLICY "venue_settings_admin_insert" ON public.venue_settings
  FOR INSERT TO authenticated
  WITH CHECK (public.current_app_role() = 'admin');
