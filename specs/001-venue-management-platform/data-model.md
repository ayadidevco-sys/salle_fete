# Data Model Specification — Manage Salle v2 ("Dar El Fête")

**Feature:** `specs/001-venue-management-platform`
**Database Engine:** Supabase PostgreSQL 15+
**Monetary Unit:** Integer **millimes** (`1 TND = 1000 millimes`)
**User Identity Type:** `text` (Firebase Auth UID from `auth.jwt()->>'sub'`)

---

## 1. Entity-Relationship Overview

```mermaid
erDiagram
    staff_profiles ||--o{ bookings : creates
    staff_profiles ||--o{ payments : records
    staff_profiles ||--o{ expenses : records
    staff_profiles ||--o{ audit_logs : performs
    halls ||--o{ hall_amenities : has
    amenities ||--o{ hall_amenities : assigned
    halls ||--o{ hall_rate_cards : defines
    halls ||--o{ bookings : hosts
    halls ||--o{ expenses : incurs
    clients ||--o{ bookings : reserves
    bookings ||--o{ booking_extras : includes
    bookings ||--o{ payments : settles
    bookings ||--o{ expenses : incurs
```

---

## 2. Tables & Validation Rules

### 2.1 `staff_profiles`
| Column | Type | Constraints | Notes |
|---|---|---|---|
| `firebase_uid` | `text` | `PRIMARY KEY` | Exact Firebase UID (`sub` claim) |
| `full_name` | `text` | `NOT NULL` | Display name in sidebar & audit trail |
| `email` | `text` | `UNIQUE NOT NULL` | Matches Firebase Email/Password account |
| `app_role` | `text` | `NOT NULL CHECK (app_role IN ('admin','reception','accountant'))` | Role authority |
| `preferred_lang` | `text` | `NOT NULL DEFAULT 'fr' CHECK (preferred_lang IN ('fr','ar'))` | Persisted UI language |
| `is_active` | `boolean` | `NOT NULL DEFAULT true` | Deactivating blocks RLS immediately |
| `created_at` | `timestamptz` | `NOT NULL DEFAULT now()` | |

### 2.2 `venue_settings` (Singleton)
| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `integer` | `PRIMARY KEY DEFAULT 1 CHECK (id = 1)` | Enforces single row |
| `name` | `text` | `NOT NULL` | Venue name (FR) |
| `name_ar` | `text` | | Venue name (AR) |
| `tagline` | `text` | | Document subtitle (FR) |
| `tagline_ar` | `text` | | Document subtitle (AR) |
| `address` | `text` | `NOT NULL` | Venue address (FR) |
| `address_ar` | `text` | | Venue address (AR) |
| `phone` | `text` | `NOT NULL` | `+216 ...` |
| `email` | `text` | | Contact email |
| `matricule_fiscal` | `text` | | Tunisian tax ID (`MF`) |
| `logo_url` | `text` | | Optional venue logo path |
| `contract_terms_fr` | `text` | | Standard A4 contract clauses (FR) |
| `contract_terms_ar` | `text` | | Standard A4 contract clauses (AR) |
| `contract_prefix` | `text` | `NOT NULL DEFAULT 'CTR'` | Prefix for sequential contract refs |
| `receipt_prefix` | `text` | `NOT NULL DEFAULT 'REC'` | Prefix for sequential receipt refs |
| `updated_at` | `timestamptz` | `NOT NULL DEFAULT now()` | |

### 2.3 `halls`, `amenities`, `hall_amenities`
- **`halls`**: `id uuid PK DEFAULT gen_random_uuid()`, `name text NOT NULL`, `name_ar text`, `capacity integer NOT NULL CHECK (capacity > 0)`, `color_hex text NOT NULL DEFAULT '#A16207' CHECK (color_hex ~ '^#[0-9A-Fa-f]{6}$')`, `description text`, `description_ar text`, `is_active boolean NOT NULL DEFAULT true`, `sort_order integer NOT NULL DEFAULT 0`, `created_at timestamptz DEFAULT now()`.
- **`amenities`**: `id uuid PK DEFAULT gen_random_uuid()`, `name text UNIQUE NOT NULL`, `name_ar text`, `icon_key text NOT NULL DEFAULT 'check'`.
- **`hall_amenities`**: `hall_id uuid REFERENCES halls(id) ON DELETE CASCADE`, `amenity_id uuid REFERENCES amenities(id) ON DELETE CASCADE`, `PRIMARY KEY (hall_id, amenity_id)`.

### 2.4 `hall_rate_cards`
| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `uuid` | `PRIMARY KEY DEFAULT gen_random_uuid()` | |
| `hall_id` | `uuid` | `NOT NULL REFERENCES halls(id) ON DELETE CASCADE` | |
| `tier` | `text` | `NOT NULL CHECK (tier IN ('NORMAL','WEEKEND','HIGH_SEASON','HOLIDAY'))` | 4 pricing tiers |
| `time_slot` | `text` | `NOT NULL CHECK (time_slot IN ('DAY','NIGHT','FULL_DAY'))` | 3 explicit slots |
| `price_millimes` | `integer` | `NOT NULL CHECK (price_millimes >= 0)` | 12 entries per hall |
| *(Constraint)* | `UNIQUE (hall_id, tier, time_slot)` | | Guarantees 1 explicit price per cell |

### 2.5 `seasons` & `holidays`
- **`seasons`**: `id uuid PK`, `name text NOT NULL`, `name_ar text`, `start_month int CHECK (1..12)`, `start_day int CHECK (1..31)`, `end_month int CHECK (1..12)`, `end_day int CHECK (1..31)`, `is_active boolean NOT NULL DEFAULT true`.
- **`holidays`**: `id uuid PK`, `name text NOT NULL`, `name_ar text`, `holiday_date date`, `month_day text CHECK (month_day IS NULL OR month_day ~ '^\d{2}-\d{2}$')`, `is_recurring boolean NOT NULL DEFAULT false`, `calendar_type text NOT NULL CHECK (calendar_type IN ('GREGORIAN','HIJRI'))`.
  - Validation rule: If `is_recurring = true`, `month_day` (`MM-DD`) MUST be set; if `is_recurring = false`, `holiday_date` (`YYYY-MM-DD`) MUST be set.

### 2.6 `clients`
| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `uuid` | `PRIMARY KEY DEFAULT gen_random_uuid()` | |
| `full_name` | `text` | `NOT NULL` | |
| `phone` | `text` | `NOT NULL` | Primary Tunisian phone (`+216 ...`) |
| `secondary_phone` | `text` | | Optional backup phone |
| `email` | `text` | | Optional email |
| `cin` | `text` | | Optional 8-digit Tunisian national ID |
| `address` | `text` | | Optional street/city for A4 contract |
| `notes` | `text` | | Private staff notes |
| `created_by` | `text` | `NOT NULL` | Firebase UID |
| `created_at` | `timestamptz` | `NOT NULL DEFAULT now()` | |

*Indexes:* `idx_clients_phone`, `idx_clients_cin`, `idx_clients_full_name`.

### 2.7 `bookings` & `booking_extras`
- **`bookings`**:
  - `id uuid PK DEFAULT gen_random_uuid()`
  - `reference_code text UNIQUE NOT NULL` (trigger auto-fills `CTR-YYYY-XXXX` if omitted)
  - `hall_id uuid NOT NULL REFERENCES halls(id) ON DELETE RESTRICT`
  - `client_id uuid NOT NULL REFERENCES clients(id) ON DELETE RESTRICT`
  - `event_date date NOT NULL`
  - `time_slot text NOT NULL CHECK (time_slot IN ('DAY','NIGHT','FULL_DAY'))`
  - `event_type text NOT NULL CHECK (event_type IN ('WEDDING','OUTIA','ENGAGEMENT','BIRTHDAY','SEMINAR','GALA','OTHER'))`
  - `guest_count integer NOT NULL CHECK (guest_count > 0)`
  - `applied_tier text NOT NULL CHECK (applied_tier IN ('NORMAL','WEEKEND','HIGH_SEASON','HOLIDAY'))`
  - `base_price_millimes integer NOT NULL CHECK (base_price_millimes >= 0)`
  - `extras_total_millimes integer NOT NULL DEFAULT 0 CHECK (extras_total_millimes >= 0)`
  - `discount_millimes integer NOT NULL DEFAULT 0 CHECK (discount_millimes >= 0)`
  - `discount_reason text`
  - `total_price_millimes integer NOT NULL CHECK (total_price_millimes >= 0)`
  - `status text NOT NULL DEFAULT 'PENDING' CHECK (status IN ('DRAFT','PENDING','CONFIRMED','COMPLETED','CANCELLED'))`
  - `cancellation_reason text`, `notes text`
  - `created_by text NOT NULL`, `updated_by text`, `created_at timestamptz DEFAULT now()`, `updated_at timestamptz DEFAULT now()`
  - *Invariant:* `total_price_millimes = GREATEST(0, base_price_millimes + extras_total_millimes - discount_millimes)`.
  - *Indexes:* `idx_bookings_hall_date (hall_id, event_date)`, `idx_bookings_event_date (event_date)`, `idx_bookings_client (client_id)`, `idx_bookings_status (status)`.
- **`booking_extras`**:
  - `id uuid PK DEFAULT gen_random_uuid()`, `booking_id uuid NOT NULL REFERENCES bookings(id) ON DELETE CASCADE`, `label text NOT NULL`, `quantity integer NOT NULL DEFAULT 1 CHECK (quantity > 0)`, `unit_price_millimes integer NOT NULL CHECK (unit_price_millimes >= 0)`.

### 2.8 `payments`
| Column | Type | Constraints | Notes |
|---|---|---|---|
| `id` | `uuid` | `PRIMARY KEY DEFAULT gen_random_uuid()` | |
| `receipt_number` | `text` | `UNIQUE NOT NULL` | Auto-filled `REC-YYYY-XXXX` |
| `booking_id` | `uuid` | `NOT NULL REFERENCES bookings(id) ON DELETE RESTRICT` | Preserves history |
| `tx_type` | `text` | `NOT NULL DEFAULT 'PAYMENT' CHECK (tx_type IN ('PAYMENT','REFUND'))` | |
| `amount_millimes` | `integer` | `NOT NULL CHECK (amount_millimes > 0)` | Always positive |
| `method` | `text` | `NOT NULL CHECK (method IN ('CASH','CHECK','TRANSFER','CARD'))` | |
| `check_number` | `text` | | Required when `method = 'CHECK'` |
| `bank_name` | `text` | | Required when `method = 'CHECK'` |
| `check_due_date` | `date` | | Maturity date for post-dated cheques |
| `check_status` | `text` | `CHECK (check_status IS NULL OR check_status IN ('PENDING','CLEARED','BOUNCED'))` | Default `'PENDING'` for `CHECK`, `NULL` otherwise |
| `payment_date` | `date` | `NOT NULL DEFAULT CURRENT_DATE` | |
| `notes` | `text` | | |
| `recorded_by` | `text` | `NOT NULL` | Firebase UID |
| `created_at` | `timestamptz` | `NOT NULL DEFAULT now()` | |

*Indexes:* `idx_payments_booking (booking_id)`, `idx_payments_date (payment_date)`, `idx_payments_cheques (method, check_status, check_due_date) WHERE method = 'CHECK'`.

### 2.9 `expenses` & `audit_logs`
- **`expenses`**: `id uuid PK`, `hall_id uuid REFERENCES halls(id) ON DELETE SET NULL`, `booking_id uuid REFERENCES bookings(id) ON DELETE SET NULL`, `category text NOT NULL CHECK (category IN ('STAFF','SECURITY','CLEANING','UTILITIES','MAINTENANCE','CATERING','DECOR','OTHER'))`, `label text NOT NULL`, `amount_millimes integer NOT NULL CHECK (amount_millimes > 0)`, `payment_method text NOT NULL DEFAULT 'CASH' CHECK (payment_method IN ('CASH','CHECK','TRANSFER','CARD'))`, `expense_date date NOT NULL DEFAULT CURRENT_DATE`, `receipt_url text` (private Storage path in `expense-receipts`), `notes text`, `recorded_by text NOT NULL`, `created_at timestamptz DEFAULT now()`.
- **`audit_logs`**: `id uuid PK`, `actor_uid text NOT NULL`, `entity_type text NOT NULL`, `entity_id text NOT NULL`, `action text NOT NULL`, `payload jsonb`, `created_at timestamptz NOT NULL DEFAULT now()`.

---

## 3. Derived Views & Atomic Triggers

### 3.1 `bookings_with_balance` (`security_invoker = true`)
Computes financial totals dynamically from `payments`:
- `total_paid_millimes`:
  `COALESCE(SUM(CASE WHEN p.tx_type = 'PAYMENT' AND COALESCE(p.check_status, 'CLEARED') <> 'BOUNCED' THEN p.amount_millimes WHEN p.tx_type = 'REFUND' THEN -p.amount_millimes ELSE 0 END), 0)`
- `pending_checks_millimes`:
  `COALESCE(SUM(CASE WHEN p.tx_type = 'PAYMENT' AND p.method = 'CHECK' AND p.check_status = 'PENDING' THEN p.amount_millimes ELSE 0 END), 0)`
- `balance_due_millimes`:
  `GREATEST(0, b.total_price_millimes - total_paid_millimes)`

### 3.2 Atomic Overlap Trigger (`trg_bookings_prevent_overlap`)
Runs `BEFORE INSERT OR UPDATE OF hall_id, event_date, time_slot, status ON bookings`:
1. If `NEW.status = 'CANCELLED'`, return `NEW` immediately.
2. Acquire transaction-scoped advisory lock `pg_advisory_xact_lock(hashtext(NEW.hall_id::text || ':' || NEW.event_date::text))` to prevent race conditions.
3. Check if any row `b` exists with `b.id <> NEW.id AND b.hall_id = NEW.hall_id AND b.event_date = NEW.event_date AND b.status <> 'CANCELLED'` AND:
   `(NEW.time_slot = 'FULL_DAY' OR b.time_slot = 'FULL_DAY' OR NEW.time_slot = b.time_slot)`.
4. If found, `RAISE EXCEPTION 'BOOKING_SLOT_CONFLICT' USING ERRCODE = 'P0001'`.

### 3.3 Refund Cap Trigger (`trg_payments_validate_refund`)
If `NEW.tx_type = 'REFUND'`, verify `NEW.amount_millimes <= current_net_paid_millimes(NEW.booking_id)`; otherwise raise `REFUND_EXCEEDS_PAID` (`P0002`).

---

## 4. State Transitions

### Booking Lifecycle
```mermaid
stateDiagram-v2
    [*] --> DRAFT : Save draft
    [*] --> PENDING : Create without deposit
    [*] --> CONFIRMED : Create with deposit > 0
    DRAFT --> PENDING : Finalize quote
    DRAFT --> CONFIRMED : Deposit recorded
    PENDING --> CONFIRMED : Deposit recorded / Manual confirm
    CONFIRMED --> COMPLETED : Event date passed & settled
    DRAFT --> CANCELLED : Cancel
    PENDING --> CANCELLED : Cancel
    CONFIRMED --> CANCELLED : Cancel (payments archived, refund optional)
```

### Cheque Lifecycle (`payments.check_status` when `method = 'CHECK'`)
```mermaid
stateDiagram-v2
    [*] --> PENDING : Cheque received
    PENDING --> CLEARED : Bank cleared
    PENDING --> BOUNCED : Bank rejected (balance restored)
    BOUNCED --> CLEARED : Re-presented & cleared
```
