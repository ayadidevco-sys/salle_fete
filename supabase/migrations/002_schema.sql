-- 002_schema.sql
-- Normalized 14-table schema for Manage Salle v2 ("Dar El Fête")
-- Monetary values: integer millimes (1 TND = 1000 millimes)
-- User identity columns: text (Firebase Auth UID from auth.jwt()->>'sub', NOT uuid)

-- 1. Staff Profiles
CREATE TABLE IF NOT EXISTS public.staff_profiles (
  firebase_uid text PRIMARY KEY,
  full_name text NOT NULL CHECK (char_length(trim(full_name)) > 0),
  email text UNIQUE NOT NULL CHECK (char_length(trim(email)) > 0),
  app_role text NOT NULL CHECK (app_role IN ('admin', 'reception', 'accountant')),
  preferred_lang text NOT NULL DEFAULT 'fr' CHECK (preferred_lang IN ('fr', 'ar')),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 2. Venue Settings (Singleton row: id = 1)
CREATE TABLE IF NOT EXISTS public.venue_settings (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  name text NOT NULL CHECK (char_length(trim(name)) > 0),
  name_ar text,
  tagline text,
  tagline_ar text,
  address text NOT NULL CHECK (char_length(trim(address)) > 0),
  address_ar text,
  phone text NOT NULL CHECK (char_length(trim(phone)) > 0),
  email text,
  matricule_fiscal text,
  logo_url text,
  contract_terms_fr text,
  contract_terms_ar text,
  contract_prefix text NOT NULL DEFAULT 'CTR' CHECK (contract_prefix ~ '^[A-Z0-9]{2,8}$'),
  receipt_prefix text NOT NULL DEFAULT 'REC' CHECK (receipt_prefix ~ '^[A-Z0-9]{2,8}$'),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- 3. Halls
CREATE TABLE IF NOT EXISTS public.halls (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(trim(name)) > 0),
  name_ar text,
  capacity integer NOT NULL CHECK (capacity > 0),
  color_hex text NOT NULL DEFAULT '#A16207' CHECK (color_hex ~ '^#[0-9A-Fa-f]{6}$'),
  description text,
  description_ar text,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 4. Amenities Catalog
CREATE TABLE IF NOT EXISTS public.amenities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text UNIQUE NOT NULL CHECK (char_length(trim(name)) > 0),
  name_ar text,
  icon_key text NOT NULL DEFAULT 'check'
);

-- 5. Hall <-> Amenities Join Table
CREATE TABLE IF NOT EXISTS public.hall_amenities (
  hall_id uuid NOT NULL REFERENCES public.halls(id) ON DELETE CASCADE,
  amenity_id uuid NOT NULL REFERENCES public.amenities(id) ON DELETE CASCADE,
  PRIMARY KEY (hall_id, amenity_id)
);

-- 6. Explicit 4x3 Rate Cards per Hall (no hidden formula overrides)
CREATE TABLE IF NOT EXISTS public.hall_rate_cards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  hall_id uuid NOT NULL REFERENCES public.halls(id) ON DELETE CASCADE,
  tier text NOT NULL CHECK (tier IN ('NORMAL', 'WEEKEND', 'HIGH_SEASON', 'HOLIDAY')),
  time_slot text NOT NULL CHECK (time_slot IN ('DAY', 'NIGHT', 'FULL_DAY')),
  price_millimes integer NOT NULL CHECK (price_millimes >= 0),
  UNIQUE (hall_id, tier, time_slot)
);

-- 7. High Seasons (supports multiple, single-month, and cross-year windows)
CREATE TABLE IF NOT EXISTS public.seasons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(trim(name)) > 0),
  name_ar text,
  start_month integer NOT NULL CHECK (start_month BETWEEN 1 AND 12),
  start_day integer NOT NULL CHECK (start_day BETWEEN 1 AND 31),
  end_month integer NOT NULL CHECK (end_month BETWEEN 1 AND 12),
  end_day integer NOT NULL CHECK (end_day BETWEEN 1 AND 31),
  is_active boolean NOT NULL DEFAULT true
);

-- 8. Tunisian Public Holidays (Gregorian recurring + Hijri specific dates)
CREATE TABLE IF NOT EXISTS public.holidays (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(trim(name)) > 0),
  name_ar text,
  holiday_date date,
  month_day text CHECK (month_day IS NULL OR month_day ~ '^\d{2}-\d{2}$'),
  is_recurring boolean NOT NULL DEFAULT false,
  calendar_type text NOT NULL CHECK (calendar_type IN ('GREGORIAN', 'HIJRI')),
  CHECK (
    (is_recurring = true AND month_day IS NOT NULL)
    OR (is_recurring = false AND holiday_date IS NOT NULL)
  )
);

-- 9. Clients CRM
CREATE TABLE IF NOT EXISTS public.clients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name text NOT NULL CHECK (char_length(trim(full_name)) > 0),
  phone text NOT NULL CHECK (char_length(trim(phone)) > 0),
  secondary_phone text,
  email text,
  cin text CHECK (cin IS NULL OR cin ~ '^[0-9]{8}$'),
  address text,
  notes text,
  created_by text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_clients_phone ON public.clients (phone);
CREATE INDEX IF NOT EXISTS idx_clients_cin ON public.clients (cin) WHERE cin IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_clients_full_name ON public.clients (full_name);

-- 10. Bookings (Contracts)
-- Note: total_paid is NEVER stored here — derived via bookings_with_balance view.
CREATE TABLE IF NOT EXISTS public.bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reference_code text UNIQUE NOT NULL,
  hall_id uuid NOT NULL REFERENCES public.halls(id) ON DELETE RESTRICT,
  client_id uuid NOT NULL REFERENCES public.clients(id) ON DELETE RESTRICT,
  event_date date NOT NULL,
  time_slot text NOT NULL CHECK (time_slot IN ('DAY', 'NIGHT', 'FULL_DAY')),
  event_type text NOT NULL CHECK (event_type IN ('WEDDING', 'OUTIA', 'ENGAGEMENT', 'BIRTHDAY', 'SEMINAR', 'GALA', 'OTHER')),
  guest_count integer NOT NULL CHECK (guest_count > 0),
  applied_tier text NOT NULL CHECK (applied_tier IN ('NORMAL', 'WEEKEND', 'HIGH_SEASON', 'HOLIDAY')),
  base_price_millimes integer NOT NULL CHECK (base_price_millimes >= 0),
  extras_total_millimes integer NOT NULL DEFAULT 0 CHECK (extras_total_millimes >= 0),
  discount_millimes integer NOT NULL DEFAULT 0 CHECK (discount_millimes >= 0),
  discount_reason text,
  total_price_millimes integer NOT NULL CHECK (total_price_millimes >= 0),
  status text NOT NULL DEFAULT 'PENDING' CHECK (status IN ('DRAFT', 'PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED')),
  cancellation_reason text,
  notes text,
  created_by text NOT NULL,
  updated_by text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (total_price_millimes = GREATEST(0, base_price_millimes + extras_total_millimes - discount_millimes))
);

CREATE INDEX IF NOT EXISTS idx_bookings_hall_date ON public.bookings (hall_id, event_date);
CREATE INDEX IF NOT EXISTS idx_bookings_event_date ON public.bookings (event_date);
CREATE INDEX IF NOT EXISTS idx_bookings_client ON public.bookings (client_id);
CREATE INDEX IF NOT EXISTS idx_bookings_status ON public.bookings (status);

-- 11. Booking Extras (Itemized Add-ons)
CREATE TABLE IF NOT EXISTS public.booking_extras (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  label text NOT NULL CHECK (char_length(trim(label)) > 0),
  quantity integer NOT NULL DEFAULT 1 CHECK (quantity > 0),
  unit_price_millimes integer NOT NULL CHECK (unit_price_millimes >= 0)
);

CREATE INDEX IF NOT EXISTS idx_booking_extras_booking ON public.booking_extras (booking_id);

-- 12. Payments & Refunds (Immutable Ledger — no DELETE RLS)
CREATE TABLE IF NOT EXISTS public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  receipt_number text UNIQUE NOT NULL,
  booking_id uuid NOT NULL REFERENCES public.bookings(id) ON DELETE RESTRICT,
  tx_type text NOT NULL DEFAULT 'PAYMENT' CHECK (tx_type IN ('PAYMENT', 'REFUND')),
  amount_millimes integer NOT NULL CHECK (amount_millimes > 0),
  method text NOT NULL CHECK (method IN ('CASH', 'CHECK', 'TRANSFER', 'CARD')),
  check_number text,
  bank_name text,
  check_due_date date,
  check_status text CHECK (check_status IS NULL OR check_status IN ('PENDING', 'CLEARED', 'BOUNCED')),
  payment_date date NOT NULL DEFAULT CURRENT_DATE,
  notes text,
  recorded_by text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (
    (method = 'CHECK' AND check_number IS NOT NULL AND bank_name IS NOT NULL AND check_status IS NOT NULL)
    OR (method <> 'CHECK' AND check_status IS NULL)
  )
);

CREATE INDEX IF NOT EXISTS idx_payments_booking ON public.payments (booking_id);
CREATE INDEX IF NOT EXISTS idx_payments_date ON public.payments (payment_date);
CREATE INDEX IF NOT EXISTS idx_payments_cheques ON public.payments (method, check_status, check_due_date)
  WHERE method = 'CHECK';

-- 13. Operating & Event-Linked Expenses
CREATE TABLE IF NOT EXISTS public.expenses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  hall_id uuid REFERENCES public.halls(id) ON DELETE SET NULL,
  booking_id uuid REFERENCES public.bookings(id) ON DELETE SET NULL,
  category text NOT NULL CHECK (category IN ('STAFF', 'SECURITY', 'CLEANING', 'UTILITIES', 'MAINTENANCE', 'CATERING', 'DECOR', 'OTHER')),
  label text NOT NULL CHECK (char_length(trim(label)) > 0),
  amount_millimes integer NOT NULL CHECK (amount_millimes > 0),
  payment_method text NOT NULL DEFAULT 'CASH' CHECK (payment_method IN ('CASH', 'CHECK', 'TRANSFER', 'CARD')),
  expense_date date NOT NULL DEFAULT CURRENT_DATE,
  receipt_url text,
  notes text,
  recorded_by text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_expenses_date ON public.expenses (expense_date);
CREATE INDEX IF NOT EXISTS idx_expenses_hall ON public.expenses (hall_id) WHERE hall_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_expenses_booking ON public.expenses (booking_id) WHERE booking_id IS NOT NULL;

-- 14. Immutable Audit Logs
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_uid text NOT NULL,
  entity_type text NOT NULL,
  entity_id text NOT NULL,
  action text NOT NULL,
  payload jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_entity ON public.audit_logs (entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON public.audit_logs (created_at DESC);
