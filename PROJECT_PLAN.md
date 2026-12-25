# Manage Salle v2 — Step-by-Step Rebuild Plan, Bilingual FR/AR Architecture & Google Stitch Prompts

> **Target Workspace:** `F:\manage_salle_project`
> **Architecture:** React 19 + TypeScript (Strict) + Vite + Tailwind CSS v4 + **Bilingual FR (LTR) / AR (RTL)** + **Firebase Auth (Email/Password)** + **Supabase PostgreSQL (JWT Third-Party Auth + Strict RLS, Zero Anonymous Calls)**
> **Design System:** `ui-ux-pro-max` Verified System -> [`design-system/manage-salle/MASTER.md`](file:///F:/manage_salle_project/design-system/manage-salle/MASTER.md) -> Google Stitch -> React Components

---

## Table of Contents

1. [Architecture Overview (Firebase Auth + Supabase JWT, Zero Anon)](#1-architecture-overview)
2. [Bilingual French (LTR) & Arabic (RTL) Architecture](#2-bilingual-fr--ar-rtl-architecture)
3. [Step-by-Step Build Plan (Phases 0–7)](#3-step-by-step-build-plan)
   - [Phase 0: Initialize Clean Workspace](#phase-0-initialize-clean-workspace)
   - [Phase 1: Firebase Authentication (Email/Password + Custom Claims)](#phase-1-firebase-authentication)
   - [Phase 2: Supabase Setup + Firebase Third-Party Auth + Zero-Anon Lockdown](#phase-2-supabase-setup--zero-anon-lockdown)
   - [Phase 3: Normalized PostgreSQL Schema, Overlap Guard & RLS SQL](#phase-3-postgresql-schema-overlap-guard--rls)
   - [Phase 4: Frontend Core Wiring (Auth Gate, Supabase JWT, i18n, Pricing Engine)](#phase-4-frontend-core-wiring)
   - [Phase 5: Design in Google Stitch Using `ui-ux-pro-max` Master Tokens](#phase-5-design-in-google-stitch)
   - [Phase 6: Build Feature Modules in Order](#phase-6-build-feature-modules-in-order)
   - [Phase 7: Security, Data Integrity, RTL & UI Verification Checklist](#phase-7-verification-checklist)
4. [Google Stitch Prompts (Updated with `ui-ux-pro-max` Design System + FR/AR Switcher)](#4-google-stitch-prompts)

---

## 1. Architecture Overview

### How Firebase Auth + Supabase JWT Works (No Anonymous Calls)

```text
[User enters Email + Password]
        │
        ▼
[Firebase Auth SDK] ──► Issues signed Firebase ID Token (JWT) containing:
                        • sub: "<firebase_uid>" (text, NOT uuid)
                        • role: "authenticated"  (custom claim required by Supabase!)
                        • app_role: "admin" | "reception" | "accountant"
        │
        ▼
[Supabase JS Client] ──► Configured with `accessToken: () => auth.currentUser.getIdToken()`
                         (Sends Firebase JWT in Authorization: Bearer <token>)
        │
        ▼
[Supabase Auth Gateway] ──► Native Firebase Third-Party Auth verifies JWT signature via
                            Google JWKS + checks Firebase Project ID (`iss` / `aud`)
        │
        ▼
[PostgreSQL + RLS] ──► • `anon` role has ZERO privileges (`REVOKE ALL`)
                       • Every table has `ENABLE ROW LEVEL SECURITY`
                       • Policies allow `TO authenticated` ONLY
                       • Identity read via `(select auth.jwt()->>'sub')`
                       • Permissions checked via `(select auth.jwt()->>'app_role')`
```

### Non-Negotiable Core Guarantees
1. **Never use `auth.uid()` in Supabase RLS** — Firebase UIDs are `text`, not PostgreSQL `uuid`. Always use `(select auth.jwt()->>'sub')`.
2. **Every Firebase user MUST have the custom claim `role: "authenticated"`** — otherwise Supabase treats the request as `anon`, which we explicitly block.
3. **Store all TND amounts in integer millimes** (`5000000` = `5 000,000 TND`) — zero floating-point drift.
4. **Enforce double-booking prevention inside PostgreSQL** — `FULL_DAY` conflicts with `DAY`, `NIGHT`, and `FULL_DAY` atomically at DB level.
5. **Never denormalize `total_paid` on `bookings`** — compute `total_paid_millimes` and `balance_due_millimes` from `payments` (`PAYMENT - REFUND`) via a SQL view.
6. **Never print with `document.write()` HTML string interpolation** — render printable A4 Contracts and Cash Receipts as safe React print components (`@media print` / `react-to-print`).

---

## 2. Bilingual French (LTR) & Arabic (RTL) Architecture

The app supports instant switching between **Français (`fr`, `dir="ltr"`)** and **العربية (`ar`, `dir="rtl"`)** from both the Login page and the persistent Top Header Bar, with preference persisted in `localStorage` and `staff_profiles.preferred_lang`.

### 2.1 i18n Stack & Document Direction Sync
- Use **`i18next` + `react-i18next`** with typed modular namespaces (`common`, `auth`, `dashboard`, `calendar`, `bookings`, `clients`, `payments`, `halls`, `expenses`, `settings`, `print`).
- On language switch, immediately update the root HTML document:
  ```ts
  document.documentElement.lang = lang; // 'fr' | 'ar'
  document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  ```
- Typography switches seamlessly via CSS (`html[lang="fr"]` -> `IBM Plex Sans`, `html[lang="ar"]` -> `IBM Plex Sans Arabic`), preserving identical optical weight and spacing so zero layout shifts occur.

### 2.2 Strict Tailwind Logical Properties Rule
- **Mandatory:** Use logical utilities everywhere so the entire layout mirrors automatically in Arabic RTL:
  - Margins/Padding: `ms-*`, `me-*`, `ps-*`, `pe-*` (never `ml-*`, `mr-*`, `pl-*`, `pr-*`)
  - Positioning: `start-*`, `end-*` (never `left-*`, `right-*`)
  - Text alignment: `text-start`, `text-end` (never `text-left`, `text-right`)
  - Borders & Radii: `border-s`, `border-e`, `rounded-s-*`, `rounded-e-*`
  - Directional icons: `rtl:scale-x-[-1]` on arrows, chevrons, and logout icons.

### 2.3 Bilingual Domain Data & Formatting
- **Enums stored as language-neutral English codes in PostgreSQL** (`CONFIRMED`, `PENDING`, `CANCELLED`, `DAY`, `NIGHT`, `FULL_DAY`, `CASH`, `CHECK`, `TRANSFER`, `CARD`, `WEDDING`, `OUTIA`, `ENGAGEMENT`, etc.) and translated at render time via i18n — NEVER store translated French strings like `'Confirmé'` or `'Espèces'` in the database!
- **Optional Arabic display columns** on configurable catalog tables (`venue_settings.name_ar`, `venue_settings.address_ar`, `venue_settings.contract_terms_ar`, `halls.name_ar`, `halls.description_ar`, `amenities.name_ar`, `holidays.name_ar`) with graceful fallback to the primary French value when empty.
- **Numbers, Phones & Codes (BiDi Safe):**
  - Always use Western Arabic digits (`0–9`, standard in Tunisia in both French and Arabic: `fr-TN` / `ar-TN-u-nu-latn`).
  - Currency label: `TND` in French (`5 000,000 TND`), `د.ت` in Arabic (`5 000,000 د.ت`).
  - Wrap phones (`+216 98 123 456`), contract/receipt refs (`CTR-2026-0001`), and MF (`1234567/A/M/000`) in `<span dir="ltr" className="inline-block tabular-nums whitespace-nowrap">`.
- **Printable Documents:** Allow printing **Contrat de Location (A4)** and **Reçu de Caisse** in **Français**, **العربية**, or **Bilingual FR/AR** with one toggle right inside the print preview!

---

## 3. Step-by-Step Build Plan

### Phase 0: Initialize Clean Workspace

1. Open `F:\manage_salle_project` and initialize Vite + React + TypeScript:
   ```powershell
   cd F:\manage_salle_project
   npm create vite@latest . -- --template react-ts
   npm install react-router-dom @tanstack/react-query firebase @supabase/supabase-js zod react-hook-form @hookform/resolvers @phosphor-icons/react i18next react-i18next recharts date-fns
   npm install -D tailwindcss @tailwindcss/vite vitest @testing-library/react jsdom
   ```
2. Configure strict TypeScript in `tsconfig.json` (`"strict": true`, `"noUncheckedIndexedAccess": true`, path alias `@/* -> ./src/*`).
3. Create `.env.example` and `.env.local` (add `.env.local` to `.gitignore`):
   ```env
   # Firebase Web SDK (public client config)
   VITE_FIREBASE_API_KEY=
   VITE_FIREBASE_AUTH_DOMAIN=
   VITE_FIREBASE_PROJECT_ID=
   VITE_FIREBASE_APP_ID=

   # Supabase (publishable key — safe ONLY because anon has 0 DB privileges & RLS is strict)
   VITE_SUPABASE_URL=https://<your-project-ref>.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=
   ```
4. Set up the clean folder structure:
   ```text
   F:\manage_salle_project\
   ├── AGENTS.md                           # Engineering & AI Agent rules
   ├── PROJECT_PLAN.md                     # This master plan
   ├── design-system/
   │   └── manage-salle/
   │       ├── MASTER.md                   # ui-ux-pro-max Design System source of truth
   │       └── pages/                      # Optional page-specific overrides
   ├── scripts/
   │   └── create-staff.ts                 # Admin CLI script to create staff users + JWT claims
   ├── supabase/
   │   └── migrations/
   │       ├── 001_lockdown_anon.sql
   │       ├── 002_schema.sql
   │       ├── 003_overlap_and_sequences.sql
   │       ├── 004_views_and_rls.sql
   │       └── 005_seed_defaults.sql
   └── src/
       ├── app/                            # Router, AuthGate, AppLayout
       ├── i18n/
       │   ├── index.ts                    # i18next setup + dir/lang sync
       │   └── locales/
       │       ├── fr/                     # French JSON namespaces
       │       └── ar/                     # Arabic JSON namespaces
       ├── lib/
       │   ├── firebase.ts                 # Firebase Auth init
       │   └── supabase.ts                 # Supabase client with Firebase JWT accessToken()
       ├── utils/
       │   ├── currency.ts                 # Millimes <-> TND/د.ت formatting
       │   └── pricing.ts                  # Pure pricing engine (+ Vitest unit tests)
       ├── components/
       │   ├── ui/                         # Reusable RTL-safe primitives (Button, Modal, Drawer, Table, Toast)
       │   └── print/                      # Safe React A4 Contract & Cash Receipt (FR / AR / Bilingual)
       └── features/
           ├── auth/                       # Login screen & AuthContext
           ├── dashboard/                  # Executive KPIs & charts
           ├── calendar/                   # Multi-hall Month & Timeline resource scheduler
           ├── bookings/                   # Directory, Create/Edit contract, Extras, Detail drawer
           ├── clients/                    # Client CRM (CIN, phones, history, balance)
           ├── payments/                   # Cashbook, Cheques tracker, Refunds, CSV export
           ├── halls/                      # Hall CRUD, color picker, 4x3 rate cards, amenities
           ├── expenses/                   # Operating & per-event expenses
           └── settings/                   # Venue profile (FR+AR), seasons, holidays, staff roles
   ```

---

### Phase 1: Firebase Authentication

1. Create a Firebase project (e.g., `manage-salle-tn`) in [Firebase Console](https://console.firebase.google.com/).
2. Enable **Authentication -> Sign-in method -> Email/Password ONLY** (keep Anonymous and public sign-ups disabled).
3. Under **Authentication -> Settings -> Authorized domains**, ensure `localhost` is listed (without protocol/port).
4. **Assign mandatory custom claims `{ role: "authenticated", app_role: "admin" | "reception" | "accountant" }`:**
   - **Option A — Recommended (100% Free Firebase Spark Plan):** Use a local Admin SDK CLI script (`scripts/create-staff.ts`) with a service account JSON kept outside git to create each staff account, run `getAuth().setCustomUserClaims(uid, { role: 'authenticated', app_role })`, and insert the matching row into Supabase `staff_profiles`.
   - **Option B — Blaze Plan (Identity Platform):** Deploy Gen 2 Blocking Functions (`beforeUserCreated` / `beforeUserSignedIn`) returning `customClaims: { role: 'authenticated', app_role: 'reception' }`.
5. Call `await user.getIdToken(true)` on login if claims were just updated so the JWT reflects the latest role immediately.

---

### Phase 2: Supabase Setup + Zero-Anon Lockdown

1. Create a Supabase project.
2. Go to **Supabase Dashboard -> Authentication -> Sign In / Providers -> Third-Party Auth -> Add Integration -> Firebase** and enter your Firebase Project ID.
3. Disable built-in Supabase Email sign-ups so Firebase is the sole auth provider.
4. Run `001_lockdown_anon.sql` to revoke **100% of anonymous privileges**:
   ```sql
   REVOKE ALL ON SCHEMA public FROM anon;
   REVOKE ALL ON ALL TABLES IN SCHEMA public FROM anon;
   REVOKE ALL ON ALL SEQUENCES IN SCHEMA public FROM anon;
   REVOKE ALL ON ALL FUNCTIONS IN SCHEMA public FROM anon;

   ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON TABLES FROM anon;
   ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON SEQUENCES FROM anon;
   ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ALL ON FUNCTIONS FROM anon;

   GRANT USAGE ON SCHEMA public TO authenticated;
   ```

---

### Phase 3: PostgreSQL Schema, Overlap Guard & RLS

#### 3.1 Normalized Bilingual-Ready Schema (`002_schema.sql`)
- **`staff_profiles`**: `firebase_uid text PRIMARY KEY`, `full_name text NOT NULL`, `email text UNIQUE NOT NULL`, `app_role text NOT NULL CHECK (app_role IN ('admin','reception','accountant'))`, `preferred_lang text NOT NULL DEFAULT 'fr' CHECK (preferred_lang IN ('fr','ar'))`, `is_active boolean NOT NULL DEFAULT true`, `created_at timestamptz DEFAULT now()`.
- **`venue_settings`**: singleton (`id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1)`), `name`, `name_ar`, `tagline`, `tagline_ar`, `address`, `address_ar`, `phone`, `email`, `matricule_fiscal`, `logo_url`, `contract_terms_fr`, `contract_terms_ar`, `contract_prefix DEFAULT 'CTR'`, `receipt_prefix DEFAULT 'REC'`, `updated_at`.
- **`halls`**: `id uuid PRIMARY KEY DEFAULT gen_random_uuid()`, `name text NOT NULL`, `name_ar text`, `capacity integer NOT NULL CHECK (capacity > 0)`, `color_hex text NOT NULL DEFAULT '#A16207'`, `description text`, `description_ar text`, `is_active boolean NOT NULL DEFAULT true`, `sort_order integer NOT NULL DEFAULT 0`, `created_at`.
- **`amenities`** & **`hall_amenities`**: `id uuid PK`, `name text UNIQUE NOT NULL`, `name_ar text`, `icon_key text`.
- **`hall_rate_cards`**: `id uuid PK`, `hall_id uuid REFERENCES halls(id) ON DELETE CASCADE`, `tier text CHECK (tier IN ('NORMAL','WEEKEND','HIGH_SEASON','HOLIDAY'))`, `time_slot text CHECK (time_slot IN ('DAY','NIGHT','FULL_DAY'))`, `price_millimes integer CHECK (price_millimes >= 0)`, `UNIQUE (hall_id, tier, time_slot)`.
- **`seasons`**: `id uuid PK`, `name text NOT NULL`, `name_ar text`, `start_month int`, `start_day int`, `end_month int`, `end_day int`, `is_active boolean DEFAULT true`.
- **`holidays`**: `id uuid PK`, `name text NOT NULL`, `name_ar text`, `holiday_date date`, `month_day text`, `is_recurring boolean NOT NULL DEFAULT false`, `calendar_type text CHECK (calendar_type IN ('GREGORIAN','HIJRI'))`.
- **`clients`**: `id uuid PK`, `full_name text NOT NULL`, `phone text NOT NULL`, `secondary_phone text`, `email text`, `cin text`, `address text`, `notes text`, `created_by text NOT NULL`, `created_at timestamptz DEFAULT now()`.
- **`bookings`**: `id uuid PK`, `reference_code text UNIQUE NOT NULL`, `hall_id uuid NOT NULL REFERENCES halls(id) ON DELETE RESTRICT`, `client_id uuid NOT NULL REFERENCES clients(id) ON DELETE RESTRICT`, `event_date date NOT NULL`, `time_slot text NOT NULL CHECK (time_slot IN ('DAY','NIGHT','FULL_DAY'))`, `event_type text NOT NULL CHECK (event_type IN ('WEDDING','OUTIA','ENGAGEMENT','BIRTHDAY','SEMINAR','GALA','OTHER'))`, `guest_count integer NOT NULL CHECK (guest_count > 0)`, `applied_tier text NOT NULL`, `base_price_millimes integer NOT NULL`, `extras_total_millimes integer NOT NULL DEFAULT 0`, `discount_millimes integer NOT NULL DEFAULT 0`, `discount_reason text`, `total_price_millimes integer NOT NULL`, `status text NOT NULL CHECK (status IN ('DRAFT','PENDING','CONFIRMED','COMPLETED','CANCELLED'))`, `cancellation_reason text`, `notes text`, `created_by text NOT NULL`, `updated_by text`, `created_at`, `updated_at`.
- **`booking_extras`**: `id uuid PK`, `booking_id uuid REFERENCES bookings(id) ON DELETE CASCADE`, `label text NOT NULL`, `quantity integer NOT NULL DEFAULT 1`, `unit_price_millimes integer NOT NULL CHECK (unit_price_millimes >= 0)`.
- **`payments`**: `id uuid PK`, `receipt_number text UNIQUE NOT NULL`, `booking_id uuid NOT NULL REFERENCES bookings(id) ON DELETE RESTRICT`, `tx_type text NOT NULL DEFAULT 'PAYMENT' CHECK (tx_type IN ('PAYMENT','REFUND'))`, `amount_millimes integer NOT NULL CHECK (amount_millimes > 0)`, `method text NOT NULL CHECK (method IN ('CASH','CHECK','TRANSFER','CARD'))`, `check_number text`, `bank_name text`, `check_due_date date`, `check_status text CHECK (check_status IN ('PENDING','CLEARED','BOUNCED'))`, `payment_date date NOT NULL DEFAULT CURRENT_DATE`, `notes text`, `recorded_by text NOT NULL`, `created_at`.
- **`expenses`**: `id uuid PK`, `hall_id uuid REFERENCES halls(id)`, `booking_id uuid REFERENCES bookings(id)`, `category text NOT NULL CHECK (category IN ('STAFF','SECURITY','CLEANING','UTILITIES','MAINTENANCE','CATERING','DECOR','OTHER'))`, `label text NOT NULL`, `amount_millimes integer NOT NULL CHECK (amount_millimes > 0)`, `payment_method text NOT NULL DEFAULT 'CASH' CHECK (payment_method IN ('CASH','CHECK','TRANSFER','CARD'))`, `expense_date date NOT NULL`, `receipt_url text`, `notes text`, `recorded_by text NOT NULL`, `created_at timestamptz DEFAULT now()`.
- **Private Storage Bucket (`expense-receipts`, optional):** Private Supabase Storage bucket (`public = false`) for uploaded expense invoices/receipts, protected by `storage.objects` RLS (`TO authenticated` only — zero `anon` read/write).
- **`audit_logs`**: `id uuid PK`, `actor_uid text NOT NULL`, `entity_type text NOT NULL`, `entity_id text NOT NULL`, `action text NOT NULL`, `payload jsonb`, `created_at timestamptz DEFAULT now()`.

#### 3.2 Atomic Overlap Guard & Sequential Refs (`003_overlap_and_sequences.sql`)
- `BEFORE INSERT OR UPDATE` trigger on `bookings` preventing any overlap on `(hall_id, event_date)` where `status <> 'CANCELLED'`:
  - `FULL_DAY` blocks `DAY`, `NIGHT`, and `FULL_DAY`.
  - `DAY` blocks `DAY` and `FULL_DAY`.
  - `NIGHT` blocks `NIGHT` and `FULL_DAY`.
- Auto-incrementing sequences formatting `CTR-YYYY-0001` and `REC-YYYY-0001`.

#### 3.3 Derived Balance View & Authenticated-Only RLS (`004_views_and_rls.sql`)
- SQL helper functions:
  - `public.current_firebase_uid()` -> `auth.jwt() ->> 'sub'` (text)
  - `public.current_app_role()` -> reads `auth.jwt() ->> 'app_role'` (fallback to active `staff_profiles.app_role`)
- `bookings_with_balance` view (`security_invoker = true`) deriving `total_paid_millimes` (`PAYMENT - REFUND`, excluding `BOUNCED` cheques) and `balance_due_millimes`.
- `ENABLE ROW LEVEL SECURITY` on every table with `TO authenticated` policies ONLY:
  - `admin`, `reception`, `accountant`: `SELECT` operational data.
  - `admin`, `reception`: `INSERT`/`UPDATE` on `clients`, `bookings`, `booking_extras`, `payments`.
  - `admin` only: mutations on `venue_settings`, `halls`, `hall_rate_cards`, `seasons`, `holidays`, `staff_profiles`, `expenses`, `DELETE` on `bookings`, and `SELECT` on `audit_logs`.
  - `anon`: **0 policies, 0 grants**.

---

### Phase 4: Frontend Core Wiring

1. **`src/lib/firebase.ts`**: Firebase Web Auth (`signInWithEmailAndPassword`, `signOut`, `onIdTokenChanged`).
2. **`src/lib/supabase.ts`**: Official Firebase Third-Party Auth `accessToken` callback returning `auth.currentUser?.getIdToken(false) ?? null`.
3. **`src/app/AuthGate.tsx`**: Blocks all queries and routes until Firebase user is signed in with `claims.role === 'authenticated'`.
4. **`src/i18n/index.ts`**: Loads `fr` & `ar` namespaces, toggles `document.documentElement.dir` (`ltr`/`rtl`) & `lang`, syncs `staff_profiles.preferred_lang`.
5. **`src/utils/currency.ts` & `src/utils/pricing.ts`**: Integer millimes formatting (`TND` / `د.ت`, `ar-TN-u-nu-latn` & `fr-TN`) + pure pricing engine with full Vitest unit tests (including single-month season edge cases, weekend daytime labels, explicit `FULL_DAY` rate card, and Hijri/Gregorian holidays).

---

### Phase 5: Design in Google Stitch

1. Reference [`design-system/manage-salle/MASTER.md`](file:///F:/manage_salle_project/design-system/manage-salle/MASTER.md) as the single visual authority.
2. In **Google Stitch**, create project `Manage Salle — Dar El Fête` and generate **Screen 2 (Executive Dashboard)** first, then **Screen 1 (Login)**, then **Screen 11 (Arabic RTL Executive Dashboard Verification)** to confirm RTL layout polish, followed by **Screens 3–10** and all modal/drawer/tab screens (**Screens 12–18**).
3. Your downloaded Stitch screens live in `F:\manage_salle_project\stitch_screens\stitch_screens\` alongside [`dar_el_f_te_design_system.md`](file:///F:/manage_salle_project/dar_el_f_te_design_system.md). Convert each exported screen into clean React 19 + Tailwind v4 components using **logical properties only** (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`, `text-end`) and **Phosphor Icons (`@phosphor-icons/react`)**.

---

### Phase 6: Build Feature Modules in Order (Single-Page Overlay Pattern)

All CRUD modals and detail drawers open **directly on top of their parent page** (never redirecting away or losing table filters/scroll position), and automatically adapt into **Bottom Sheets** on mobile screens:

1. **Auth, App Shell & Language Switcher (`FR | عربي`)**: Login page (Screen 1), Role-aware sidebar (flips left/right in LTR/RTL), compact 60px top bar with `⌘K` search, toast notifications.
2. **Settings & Halls**: Bilingual Venue Profile (Screen 10), High Seasons & Tunisian Holidays + inline Add Holiday form (Screen 13), Staff Accounts & Role Permissions (Screen 14), Hall portfolio grid (Screen 9), and **Add/Edit Hall Slide-Over Drawer** with full 4×3 TND rate matrix & 8-swatch color picker (Screen 12).
3. **Clients CRM**: Master-detail client directory (Screen 7) + **Add/Edit Client Centered Modal** (Screen 17).
4. **Multi-Hall Resource Calendar**: Month + Timeline/Hall view (Screen 3) showing distinct hall colors, split `Jour`/`Nuit`/`Journée Complète` slots, and Day Availability Inspector.
5. **Bookings & Contracts (Single Page `/bookings`)**: Paginated/sortable table (Screen 4) + **Create/Edit Contract Wide Centered Modal** (Screen 5, `?action=new`) + **Contract Detail & A4 Preview Slide-Over Drawer** (Screen 6, `?contract=CTR-...`) with live pricing breakdown, Extras/Add-ons, and conflict prevention.
6. **Payments, Cheques & Safe Bilingual Print Views**: Cashbook & Cheque Maturity Tracker (`PENDING / CLEARED / BOUNCED`, Screen 8) + **Record Payment/Refund Modal** & **Printable Cash Receipt Modal** (Screen 16) + CSV export + safe React Print Views in FR, AR, or Bilingual.
7. **Expenses & Live Dashboard**: Expenses Tracker page `/expenses` (Screen 15) + **Add/Edit Expense Centered Modal** (Screen 18) + live Executive Dashboard analytics (Screens 2 & 11).

---

### Phase 7: Verification Checklist

- [ ] **Zero-Anon Security Test**: Requesting `/rest/v1/bookings` with only `apikey` (no Firebase JWT) returns `401`/`403` and `0` rows.
- [ ] **Role Enforcement Test**: `reception` JWT cannot delete halls, mutate rate cards, or read `audit_logs`; `accountant` JWT is strictly read-only.
- [ ] **Double-Booking Test**: Inserting `NIGHT` when `FULL_DAY` exists on same `(hall_id, event_date)` fails at PostgreSQL trigger level.
- [ ] **Bilingual & RTL Audit**: Switch `FR <-> AR` on every single screen — verify sidebar flips cleanly, zero horizontal overflow, chevrons mirror, phones/TND amounts stay cleanly `dir="ltr"`, and A4 Contract / Receipt print cleanly in both French and Arabic.
- [ ] **XSS Safety Test**: `<script>alert(1)</script>` in client name or notes renders safely as escaped text in UI and print preview.
- [ ] **Strict TypeScript & Tests**: `tsc --noEmit` (`strict: true`) passes with 0 errors; Vitest pricing & millimes suite passes 100%.

---

## 4. Google Stitch Prompts

> **Design System Source:** Derived directly from [`design-system/manage-salle/MASTER.md`](file:///F:/manage_salle_project/design-system/manage-salle/MASTER.md) (`ui-ux-pro-max` Luxury/Premium Brand + Hotel/Hospitality + IBM Plex Bilingual System).
> **Order of Generation:** Generate **Screen 2** first to lock the design language, then **Screen 1**, **Screen 11 (Arabic RTL preview)**, **Screens 3–10**, and the dedicated modal/drawer/tab prompts (**Screens 12–18**).

---

### Screen 1: Staff Login Page (`/login`)

```markdown
A calm, trustworthy luxury hospitality staff sign-in page for a Tunisian wedding and celebration hall management platform ("Dar El Fête"), supporting French and Arabic switching with email and password authentication only.

**DESIGN SYSTEM (REQUIRED):**
- Platform: Web, Desktop-first (responsive on tablet/mobile)
- Theme: Light split-screen layout, refined Swiss minimalism meets luxury hospitality
- Background Canvas: Warm Alabaster (#FAFAF9)
- Form Surface: Pure White (#FFFFFF) with 1px Warm Stone border (#D6D3D1)
- Brand Panel Surface: Obsidian Stone (#1C1917) with subtle architectural geometric gold accent lines
- Primary CTA Accent: Antique Brass Gold (#A16207) with white text (#FFFFFF) and hover (#854D0E)
- Text Primary: Deep Ink (#0C0A09); Text Secondary: Warm Charcoal (#44403C); Text Muted: Slate Stone (#57534E)
- Typography: Cormorant Garamond (editorial display title) + IBM Plex Sans (UI) + IBM Plex Sans Arabic (Arabic toggle), 14px base body
- Icons: Crisp thin vector icons (Phosphor regular 1.5px stroke), zero emojis
- Corners & Elevation: Gently rounded cards (16px), inputs (10px), crisp hairline borders with ultra-subtle shadow

**Page Structure:**
1. **Left Brand Panel (45% width):** Obsidian Stone (#1C1917) full-height showcase featuring a refined gold line emblem and brand mark ("Dar El Fête"), editorial architectural reception hall photography with warm charcoal vignette, concise subtitle ("Gestion des Salles de Réception, Contrats & Trésorerie"), and quiet footer ("Accès réservé à l'équipe autorisée").
2. **Right Sign-In Workspace (55% width):** Warm Alabaster (#FAFAF9) canvas with:
   - Top-right bilingual language switcher segmented pill (`FR | العربية`) with globe icon
   - Centered Pure White (#FFFFFF) login card (max-width 420px, 32px padding) containing:
     - Heading ("Connexion Espace Gestion") and helper subtitle ("Identifiez-vous avec votre compte professionnel")
     - Labeled Email input ("Adresse email professionnelle")
     - Labeled Password input ("Mot de passe") with eye visibility toggle icon
     - Row with "Rester connecté" checkbox and "Mot de passe oublié ?" link
     - Full-width Antique Brass Gold (#A16207) primary CTA button ("Se connecter")
     - Subtle security footer with vector lock icon ("Session chiffrée Firebase • Rôles : Direction, Réception, Comptabilité") — no public registration link.
```

---

### Screen 2: Executive Dashboard (`/dashboard` — French LTR)

```markdown
An executive hospitality operations dashboard for a Tunisian celebration hall complex displaying real-time TND revenue, collected cash, pending balances, multi-hall occupancy, and post-dated cheque alerts with clean Swiss precision.

**DESIGN SYSTEM (REQUIRED):**
- Platform: Web, Desktop-first SaaS dashboard (8px spacing rhythm, high-clarity operational density)
- Theme: Light, Luxury Hospitality + Minimalism & Swiss Style, generous breathing room, zero neon colors
- Background Canvas: Warm Alabaster (#FAFAF9)
- Navigation Sidebar: Obsidian Stone (#1C1917) fixed 248px rail with crisp white active item and Antique Brass Gold (#A16207) subtle indicator bar
- Card Surface: Pure White (#FFFFFF) with 1px Warm Stone border (#D6D3D1) and 14px radius
- Primary CTA: Antique Brass Gold (#A16207) with white text (#FFFFFF)
- Semantic Colors: Deep Emerald (#15803D) for collected/confirmed, Deep Ochre (#B45309) for pending, Crimson (#DC2626) for alerts/overdue, Mediterranean Navy (#1E3A8A) for info/season tags
- Distinct Hall Palette: Antique Gold (#A16207), Mediterranean Navy (#1E3A8A), Emerald Oasis (#0F766E), Velvet Burgundy (#9F1239)
- Text Primary: Deep Ink (#0C0A09); Text Secondary: Warm Charcoal (#44403C); Text Muted: Slate Stone (#57534E)
- Typography: IBM Plex Sans (14px body, 22px H1) + IBM Plex Mono (tabular-nums, single-line non-wrapping TND figures)
- Icons: Phosphor regular vector icons (16px/20px), zero emojis

**Page Structure:**
1. **Left Navigation Sidebar (248px, Obsidian Stone #1C1917):** Venue monogram + title ("Complexe Palais des Fêtes"), clean grouped nav items (`Tableau de bord` [active], `Planning des Salles`, `Réservations & Contrats`, `Clients CRM`, `Comptabilité & Chèques`, `Dépenses`, `Salles & Tarifs`, `Paramètres`), and bottom staff profile card (name, role pill `Admin`, logout icon).
2. **Compact Sticky Top Bar (60px, Pure White #FFFFFF with bottom border #E7E5E4):** Page title ("Tableau de bord") on start, global search input ("Rechercher client, contrat, +216... ⌘K"), Month selector ("Juillet 2026"), compact **`FR | العربية`** language switcher pill, and Antique Brass Gold primary CTA button ("+ Nouveau Contrat") — no giant hero banner.
3. **KPI Summary Row (4 equal cards):**
   - Card 1: "Chiffre d'Affaires Contrats" — large tabular `48 500 TND` + Emerald trend pill `+14%`
   - Card 2: "Cash & Acomptes Encaissés" — Emerald `36 200 TND` + thin progress bar `75% encaissé`
   - Card 3: "Solde Restant à Percevoir" — Ochre `12 300 TND` + `4 contrats avant fête`
   - Card 4: "Taux d'Occupation Créneaux" — `64%` + `18 / 28 créneaux réservés`.
4. **Analytics Row (12-column grid: 8 + 4):**
   - Left (8 cols): Clean grouped bar chart "Revenus, Encaissements & Dépenses (6 mois)" using Navy (#1E3A8A), Emerald (#15803D), and Stone (#A8A29E) bars with subtle horizontal gridlines.
   - Right (4 cols): Donut chart "Répartition par Salle" with all 4 halls distinctly colored from the Hall Palette (Gold, Navy, Teal, Burgundy) and aligned tabular legend rows.
5. **Operations Row (12-column grid: 8 + 4):**
   - Left (8 cols): "Prochaines Fêtes & Soldes" compact 14px table (Date & Créneau chip, Client & colored Hall dot, Event Type, Single-line Total & Reste in TND, Status pill).
   - Right (4 cols): "Alertes Trésorerie & Chèques" action list highlighting post-dated cheques maturing within 7 days (bank, due date, TND amount) and upcoming unpaid contracts.
```

---

### Screen 3: Multi-Hall Resource Planning Calendar (`/calendar`)

```markdown
A crisp multi-hall event scheduling calendar for Tunisian reception halls displaying distinct hall colors, explicit Day/Night/Full-Day time slots, and a right-hand availability inspector drawer.

**DESIGN SYSTEM (REQUIRED):**
- Platform: Web, Desktop-first
- Theme: Light, Swiss functional clarity + Luxury Hospitality warmth, calm scannable grid
- Background Canvas: Warm Alabaster (#FAFAF9)
- Card Surface: Pure White (#FFFFFF) with 1px Warm Stone border (#D6D3D1)
- Primary CTA: Antique Brass Gold (#A16207) with white text (#FFFFFF)
- Distinct Hall Colors: Grande Salle Impériale (#A16207), Palais Les Carthage (#1E3A8A), Espace Elyssa (#0F766E), Salon Royal (#9F1239)
- Text Primary: Deep Ink (#0C0A09); Text Muted: Slate Stone (#57534E)
- Typography: IBM Plex Sans (14px UI) + IBM Plex Mono (tabular dates & TND amounts)
- Icons: Phosphor regular vector icons (Sun, Moon, Sparkle/Star for holiday), zero emojis

**Page Structure:**
1. **Persistent Sidebar & Compact 60px Top Bar:** Active nav "Planning des Salles", `FR | العربية` toggle, and "+ Nouveau Contrat" button.
2. **Calendar Control Bar:** View mode segmented control (`Mois` | `Timeline Salles`), Month pager (`< Juillet 2026 >` + `Aujourd'hui`), toggleable Hall filter pills each with its distinct colored dot, and subtle icon legend (`Jour`, `Nuit`, `Journée Complète`, `Haute Saison`, `Jour Férié`).
3. **Split Scheduling Workspace (8 cols + 4 cols):**
   - **Left (8 cols) — Monthly Grid:** Tight, balanced 7-column Mon–Sun calendar with zero dead whitespace. Cells stay clean white (`#FFFFFF`); Holidays show a refined Navy (#1E3A8A) corner dot and High Season shows a subtle top hairline (never blinding orange blocks). Booked events render as crisp slim bars colored by their Hall's unique hex + Sun/Moon icon + client surname.
   - **Right (4 cols) — Day Availability Inspector:** Displays selected full date ("Samedi 25 Juillet 2026") + subtle Holiday pill ("Fête de la République"). Lists one card per Hall with its colored leading stripe, capacity, and **two explicit slot rows**:
     - `Journée` row: "Disponible" + "+ Réserver" button OR booked client summary
     - `Nuit` row: booked client name, event type, total TND, and "Voir contrat" link (or merged card if `Journée Complète` is reserved).
```

---

### Screen 4: Bookings & Contracts Directory (`/bookings`)

```markdown
A clean, high-readability contracts and reservations directory table for reception hall staff, engineered for rapid filtering, single-line TND financial columns, and instant contract actions.

**DESIGN SYSTEM (REQUIRED):**
- Platform: Web, Desktop-first
- Theme: Light, Luxury Hospitality + Swiss Table Discipline
- Background Canvas: Warm Alabaster (#FAFAF9)
- Card Surface: Pure White (#FFFFFF) with 1px Warm Stone border (#D6D3D1)
- Table Header Surface: Soft Stone (#F5F5F4)
- Primary CTA: Antique Brass Gold (#A16207) with white text (#FFFFFF)
- Semantic Status Pills: Deep Emerald (#15803D) for Confirmé, Deep Ochre (#B45309) for En attente, Slate (#57534E) for Brouillon, Crimson (#DC2626) for Annulé
- Typography: IBM Plex Sans (14px table body, 12px uppercase headers) + IBM Plex Mono (single-line non-wrapping tabular TND)
- Icons: Phosphor regular vector icons, zero emojis

**Page Structure:**
1. **Persistent Sidebar & Compact 60px Top Bar:** Title "Réservations & Contrats" + count pill (`42`), `FR | العربية` switcher, secondary "Exporter CSV" button, and Antique Brass Gold "+ Nouveau Contrat" CTA.
2. **Status Tabs & Filter Bar:**
   - Horizontal filter pills with counts (`Tous (42)`, `Confirmés (28)`, `En attente (9)`, `Solde impayé (11)`, `Annulés (5)`)
   - Clean filter row: search field (client, `+216`, CIN, `CTR-2026-`), Hall select, Event Type select, and Date Range selector — all dropdowns with generous trailing padding so text never overlaps chevrons.
3. **Contracts Table (generous 60px rows, zero awkward text wrapping):**
   - `Réf & Date`: `CTR-2026-014` + formatted date + single-line slot chip (`Nuit` / `Journée` / `Complète`)
   - `Salle & Fête`: Colored Hall dot + Hall name + Event type badge + guest count
   - `Client`: Full name + `+216` phone + CIN
   - `Montant Net`: Single-line tabular TND + subtle green discount caption if applied
   - `Paiement & Solde`: Progress bar + single-line `Reste : 2 500 TND`
   - `Statut`: Single-line status pill
   - `Actions`: Compact icon buttons (`Voir`, `Modifier`, `Imprimer A4`).
4. **Pagination Footer:** Range count (`1–10 sur 42`) and page controls.
```

---

### Screen 5: Create / Edit Booking Contract Modal (`Wide Centered Modal` on `/bookings` — Bottom Sheet on Mobile)

> **Single-Page UX Note:** Opens directly over Screen 4 (`Réservations & Contrats`) when clicking `+ Nouveau Contrat` or Edit — no page redirect, sidebar and table stay behind the dimmed scrim (`Esc` or `X` to close).

```markdown
A structured two-column contract creation and editing workspace rendered inside a wide centered modal overlay over the Bookings table (without duplicating the main app sidebar or top language bar), featuring live automatic pricing, a calm light availability picker, add-on services, and initial deposit recording.

**DESIGN SYSTEM (REQUIRED):**
- Platform: Web, Desktop-first
- Theme: Light, calm editorial form architecture with a sticky right-hand financial summary
- Background Canvas: Warm Alabaster (#FAFAF9)
- Form Cards: Pure White (#FFFFFF) with 1px Warm Stone border (#D6D3D1)
- Sticky Summary Panel: Soft Stone (#F5F5F4) with 3px top accent bar in Antique Brass Gold (#A16207)
- Primary CTA: Antique Brass Gold (#A16207) with white text (#FFFFFF)
- Text Primary: Deep Ink (#0C0A09); Text Secondary: Warm Charcoal (#44403C)
- Typography: IBM Plex Sans (14px inputs/labels) + IBM Plex Mono (tabular TND calculations)
- Icons: Phosphor regular vector icons, zero emojis

**Page Structure:**
1. **Top Action Bar:** Back breadcrumb ("← Retour aux contrats"), title ("Nouveau Contrat • CTR-2026-015"), `FR | العربية` toggle, secondary "Enregistrer Brouillon", and primary "Valider le Contrat".
2. **Left Column (65% width) — 4 Clean Numbered Cards:**
   - **1. Client:** Searchable client selector (with "+ Nouveau client rapide" inline drawer/fields) capturing Full Name, Phone `+216`, Secondary Phone, CIN, and Email.
   - **2. Salle, Date & Créneau:** Visual Hall cards (colored dot + capacity), Time Slot segmented toggle (`Journée` | `Nuit` | `Journée Complète`), and a **clean light-themed availability calendar** (available days in crisp white, conflicting/booked dates muted with subtle crimson slash, subtle Navy/Gold dots for Holidays and High Season — zero dark neon boxes!). Plus Event Type select and Guest Count input with capacity indicator.
   - **3. Prestations & Options (Extras):** Editable line items table (Label, Qty, Unit Price TND, Subtotal) with "+ Ajouter une option".
   - **4. Acompte Initial & Notes:** Deposit amount (TND), Payment Method (`Espèces`, `Chèque`, `Virement`, `Carte`), conditional Cheque fields (N° Chèque, Banque, Date d'échéance), and Contract Notes.
3. **Right Column (35% width) — Sticky Live Pricing Breakdown Card:**
   - Applied Rate Tier badge (e.g., `Tarif Haute Saison • Nuit`) + Hall & Date summary
   - Tabular breakdown: Tarif Salle Base, Total Options/Extras, Remise input (TND) + Motif input
   - Bold **Total Net Contrat (TND)**
   - Minus Deposit -> **Reste à régler (TND)**
   - Resulting Status indicator pill (`Confirmé` in Emerald or `En attente / Devis` in Ochre).
```

---

### Screen 6: Booking Detail & Printable A4 Contract Drawer (`Right Slide-Over Drawer` on `/bookings` — Bottom Sheet on Mobile)

> **Single-Page UX Note:** Slides in from the right (left in Arabic RTL) over Screen 4 when clicking any booking row, so reception staff can inspect contracts, add payments, or print the A4 contract without leaving the Bookings table.

```markdown
A contract management detail view rendered inside a wide right-side slide-over drawer over the Bookings table, paired with a live official A4 printable rental contract preview ("Contrat de Location de Salle") supporting French, Arabic, or Bilingual print modes.

**DESIGN SYSTEM (REQUIRED):**
- Platform: Web, Desktop-first (with crisp A4 document preview card)
- Theme: Light, Luxury Hospitality Stationery + Swiss Operational Clarity
- Background Canvas: Warm Alabaster (#FAFAF9)
- Card Surface: Pure White (#FFFFFF) with 1px Warm Stone border (#D6D3D1)
- Primary CTA: Antique Brass Gold (#A16207) with white text (#FFFFFF)
- Typography: Cormorant Garamond / Amiri (A4 contract letterhead) + IBM Plex Sans / IBM Plex Sans Arabic (body) + IBM Plex Mono (TND amounts & refs)
- Icons: Phosphor regular vector icons, zero emojis anywhere (especially on printed contract)

**Page Structure:**
1. **Top Header Bar:** Breadcrumb (`Réservations / CTR-2026-014`), client name + status pill, `FR | العربية` toggle, and action buttons: "Modifier", "Enregistrer Paiement", primary "Imprimer Contrat A4", and overflow menu ("Annuler l'événement").
2. **Summary Metric Strip (4 compact cards):** Date & Créneau, Salle & Invités, Total Contrat Net (TND), and Solde Restant Dû (TND) with payment completion bar.
3. **Two-Column Split Layout (60% / 40%):**
   - **Left Column (60%):** Client Profile card (Name, CIN, Phones, Address), Pricing & Extras breakdown table, and Payments/Refunds timeline table (Receipt N° `REC-2026-041`, Date, Method, Cheque Status, Amount TND, direct "Reçu" button) + "+ Nouveau Versement / Remboursement".
   - **Right Column (40%):** Live **A4 Official Contract Preview** with print-language segmented selector (`Français` | `العربية` | `Bilingue`) above the sheet. The A4 preview shows refined venue letterhead (Logo, Name, Address, Phone, `MF : 1234567/A/M/000`), Contract Number, Parties & Event Terms grid, Net Financial Summary, Conditions Générales, and dual signature boxes ("Signature Client" & "Cachet Direction").
```

---

### Screen 7: Clients CRM Directory & Profile (`/clients`)

```markdown
A clean master-detail client CRM directory for a celebration hall venue tracking Tunisian client contact details, CIN numbers, repeat bookings, lifetime revenue, and unpaid balances.

**DESIGN SYSTEM (REQUIRED):**
- Platform: Web, Desktop-first
- Theme: Light, Luxury Hospitality CRM, airy table and structured detail pane
- Background Canvas: Warm Alabaster (#FAFAF9)
- Card Surface: Pure White (#FFFFFF) with 1px Warm Stone border (#D6D3D1)
- Primary CTA: Antique Brass Gold (#A16207) with white text (#FFFFFF)
- Text Primary: Deep Ink (#0C0A09); Text Muted: Slate Stone (#57534E)
- Typography: IBM Plex Sans (14px) + IBM Plex Mono (phones, CIN, TND)
- Icons: Phosphor regular vector icons, zero emojis

**Page Structure:**
1. **Persistent Sidebar & Compact 60px Top Bar:** Title "Clients & Contacts", search bar (Name, `+216`, CIN, email), filter chip ("Solde impayé uniquement"), `FR | العربية` switcher, and primary "+ Nouveau Client" CTA.
2. **Master-Detail Split Workspace (65% / 35%):**
   - **Left (65%) — Clients Table:** Monogram avatar, Full Name & Email, Primary & Secondary Phones (`+216`), CIN badge, Total Events, Lifetime Value (TND), and Outstanding Balance (Ochre if > 0).
   - **Right (35%) — Selected Client Profile Panel:** Header with Edit button, structured details (CIN, phones, address, staff notes), 3 mini KPI tiles (`Contrats`, `Total Facturé`, `Reste Dû`), chronological booking history cards with status badges, and full-width "+ Nouvelle Réservation pour ce client" CTA.
```

---

### Screen 8: Payments, Cashbook & Cheques Tracker (`/payments`)

```markdown
A precision financial cashbook and post-dated cheque tracker for a Tunisian event hall managing cash, cheques with maturity dates, transfers, cards, refunds, and safe printable cash receipts.

**DESIGN SYSTEM (REQUIRED):**
- Platform: Web, Desktop-first
- Theme: Light, Financial Swiss Clarity + Obsidian Highlight Card
- Background Canvas: Warm Alabaster (#FAFAF9)
- Treasury Hero Card: Obsidian Stone (#1C1917) with Crisp White tabular TND & subtle Gold accent
- Standard Cards: Pure White (#FFFFFF) with 1px Warm Stone border (#D6D3D1)
- Semantic Colors: Deep Emerald (#15803D) for Encaissement / Chèque Encaissé, Deep Ochre (#B45309) for Chèque En attente, Crimson (#DC2626) for Remboursement / Chèque Impayé
- Typography: IBM Plex Sans (14px) + IBM Plex Mono (tabular TND)
- Icons: Phosphor regular vector icons, zero emojis

**Page Structure:**
1. **Persistent Sidebar & Compact 60px Top Bar:** Title "Comptabilité, Caisse & Chèques", Date Range picker, `FR | العربية` switcher, secondary "Exporter CSV", and primary "+ Enregistrer Paiement".
2. **Treasury Summary Row (4 cards):** Obsidian Stone "Trésorerie Nette Encaissée" (Payments minus Refunds & bounced cheques), "Espèces (Cash)", "Chèques Bancaires" (with pending maturity count badge), and "Virements & TPE".
3. **Section Tabs:** `Journal des Encaissements` | `Échéancier des Chèques` | `Remboursements`.
4. **Filter Strip:** Search input (client, receipt N° `REC-`, cheque N°, bank), Payment Method select (generous trailing padding so text never collides with chevron), and Cheque Status select.
5. **Ledger Table:** Receipt N°, Date, Client & clickable Contract Ref, Transaction Type pill, Payment Method, Cheque Bank / Due Date & inline Status badge (`En attente / Encaissé / Impayé`), single-line tabular TND Amount, and "Reçu" print button.
6. **Printable Cash Receipt Preview Modal (triggered from "Reçu"):** Clean typographic official receipt with `FR | عربي` print toggle, Venue Header (`MF :`), Receipt N°, Client & Event details, `MONTANT VERSÉ`, Contract Net / Paid / Balance Due, and Stamp box — zero raw emojis.
```

---

### Screen 9: Halls & 4×3 Rate Card Configuration (`/halls`)

```markdown
A structured venue halls and rate card manager enabling owners to configure hall capacities, curated hall colors, bilingual names, amenities, and an explicit 4-tier by 3-slot TND pricing matrix.

**DESIGN SYSTEM (REQUIRED):**
- Platform: Web, Desktop-first
- Theme: Light, Luxury Hospitality Catalog & Structured Pricing Matrix
- Background Canvas: Warm Alabaster (#FAFAF9)
- Card Surface: Pure White (#FFFFFF) with 1px Warm Stone border (#D6D3D1)
- Primary CTA: Antique Brass Gold (#A16207) with white text (#FFFFFF)
- Distinct Hall Top Bars: Gold (#A16207), Navy (#1E3A8A), Teal (#0F766E), Burgundy (#9F1239)
- Typography: IBM Plex Sans (14px) + IBM Plex Mono (single-line tabular TND matrix)
- Icons: Phosphor regular vector icons, zero emojis

**Page Structure:**
1. **Persistent Sidebar & Compact 60px Top Bar:** Title "Salles & Grille Tarifaire", toggle ("Afficher archivées"), `FR | العربية` switcher, and primary "+ Ajouter une Salle" CTA.
2. **Spacious 2-Column Hall Cards Grid (zero cramped 3-column wrapping):**
   - Top 4px color accent strip matching `hall.color_hex`
   - Header: Hall Name (French + subtle Arabic subtitle), Active/Archived switch, Capacity pill (`1 000 invités`), Edit & Archive icon buttons
   - **Compact 4×3 Rate Card Table** (Rows: Semaine, Week-end, Haute Saison, Jour Férié | Columns: Journée, Nuit, Journée Complète) with single-line non-wrapping TND values
   - **Clean Amenity Tags Row:** Max 5 compact Soft Stone chips + "+4 autres" pill (keeping every card compact and uniform height).
3. **Add / Edit Hall Slide-Over Drawer:** Bilingual Name & Description fields (FR + AR), Capacity, **8-Swatch Visual Color Picker**, interactive 4×3 numeric TND rate matrix, and 2-column Amenities checklist with custom amenity input.
```

---

### Screen 10: Venue Settings, Seasons, Holidays & Staff Roles (`/settings`)

```markdown
A refined tabbed administration console for configuring bilingual venue identity and document headers, multiple high-season periods, Tunisian Gregorian and Hijri holidays, and role-based staff accounts.

**DESIGN SYSTEM (REQUIRED):**
- Platform: Web, Desktop-first
- Theme: Light, uncluttered executive settings console
- Background Canvas: Warm Alabaster (#FAFAF9)
- Card Surface: Pure White (#FFFFFF) with 1px Warm Stone border (#D6D3D1)
- Primary CTA: Antique Brass Gold (#A16207) with white text (#FFFFFF)
- Text Primary: Deep Ink (#0C0A09); Text Muted: Slate Stone (#57534E)
- Typography: IBM Plex Sans + IBM Plex Sans Arabic + IBM Plex Mono
- Icons: Phosphor regular vector icons, zero emojis

**Page Structure:**
1. **Persistent Sidebar & Compact 60px Top Bar:** Title "Paramètres & Administration", `FR | العربية` switcher, and subtle auto-save / save status badge.
2. **Horizontal Tab Navigation:** `Établissement & Impression` | `Périodes Haute Saison` | `Jours Fériés (TN)` | `Équipe & Rôles`.
3. **Tab 1 — Établissement & Impression (Split 7/5 Grid):**
   - Left (7 cols): Bilingual venue fields (Nom FR & الاسم بالعربية, Slogan FR/AR, Adresse FR/AR, Téléphone, Email, Matricule Fiscal, Contract/Receipt prefixes, Conditions Générales FR/AR, Logo uploader) + "Enregistrer" CTA.
   - Right (5 cols): **Live Document Header Preview** toggling between FR and AR so the owner sees exactly how contracts and receipts will print.
4. **Tab 2 — Périodes Haute Saison:** Clean table supporting multiple seasonal windows with Active toggles and "+ Ajouter une période".
5. **Tab 3 — Jours Fériés Tunisiens:** Table displaying Holiday Name (FR/AR), Date, Calendar Type pill (`Grégorien Récurrent` vs `Hégirien / Ponctuel`), Delete action, "+ Ajouter Jour Férié", and "Charger calendrier officiel TN".
6. **Tab 4 — Équipe & Rôles (Admin only):** Staff table (Name, Email, Role pill: `Admin` Gold, `Réception` Teal, `Comptable` Navy, Active toggle) + clear Role Permissions Matrix card.
```

---

### Screen 11: Arabic RTL Verification View — Executive Dashboard (`dir="rtl"`, `lang="ar"`)

```markdown
The exact Executive Dashboard from Screen 2 rendered natively in right-to-left Arabic ("لوحة التحكم — دار الحفلات") to verify full RTL mirroring, Arabic typography balance, and BiDi-safe TND currency formatting.

**DESIGN SYSTEM (REQUIRED):**
- Platform: Web, Desktop-first, **strictly RTL (`dir="rtl"`)**
- Theme: Light, Luxury Hospitality + Swiss Clarity (identical tokens to Screen 2)
- Background Canvas: Warm Alabaster (#FAFAF9)
- Navigation Sidebar: Obsidian Stone (#1C1917) anchored on the **RIGHT side** (248px) with Antique Brass Gold (#A16207) indicator on the right edge
- Card Surface: Pure White (#FFFFFF) with 1px Warm Stone border (#D6D3D1)
- Typography: **IBM Plex Sans Arabic** (14px body, 1.65 line-height, 22px H1) + **IBM Plex Mono** (`dir="ltr"`, tabular Western numerals `0–9` with `د.ت` suffix)
- Icons: Phosphor regular vector icons with directional arrows mirrored for RTL, zero emojis

**Page Structure:**
1. **Right-Anchored Navigation Sidebar (Obsidian Stone #1C1917):** Brand header ("مجمع قصر الأفراح"), RTL nav items (`لوحة التحكم` [active], `رزنامة القاعات`, `الحجوزات والعقود`, `الحرفاء`, `المحاسبة والشيكات`, `المصاريف`, `القاعات والتعريفات`, `الإعدادات`), and bottom staff profile card ("مدير").
2. **Compact Sticky Top Bar (60px, RTL flow):** Page title ("لوحة التحكم") on the right, search input ("ابحث بالاسم، رقم العقد، الهاتف...") in the center, Month selector ("جويلية 2026"), active **`العربية | FR`** switcher pill, and primary Antique Brass Gold button ("+ عقد جديد") on the left.
3. **KPI Summary Row (4 RTL cards, right-to-left reading order):**
   - "رقم المعاملات (العقود)": `48 500 د.ت`
   - "المبالغ والتسبيقات المقبوضة": `36 200 د.ت` (`75% مقبوض`)
   - "المبلغ المتبقي للخلاص": `12 300 د.ت`
   - "نسبة إشغال القاعات": `64%`
4. **Analytics & Operations Rows:** Mirrored 8+4 grids showing Arabic chart titles ("المداخيل والمصاريف", "توزيع الحجوزات حسب القاعة" with all 4 distinct hall colors), RTL upcoming events table ("الحفلات القادمة والمتبقي") with cleanly isolated LTR phone numbers (`+216 98 123 456`) and TND figures (`5 000 د.ت`), and "تنبيهات الخزينة والشيكات" card on the left column.
```

---

### Screen 12: Add / Edit Hall Drawer (`Slide-Over Drawer` on `/halls` — Bottom Sheet on Mobile)

```markdown
Match the exact design system, colors, and typography of the Salles & Grille Tarifaire screen. A clean right-side slide-over drawer (or wide modal) over the dimmed Salles & Grille Tarifaire page for creating or editing a celebration hall, its bilingual names, curated color swatch, 4x3 TND rate card matrix, and included amenities.

**DESIGN SYSTEM (REQUIRED):**
- Platform: Web, Desktop-first overlay (720px wide right slide-over drawer over dimmed #0C0A09/45 backdrop)
- Theme: Light, Luxury Hospitality + Swiss Form Discipline
- Drawer Surface: Pure White (#FFFFFF) with 1px Warm Stone border (#D6D3D1); Section panels in Soft Stone (#F5F5F4)
- Primary CTA: Antique Brass Gold (#A16207) with white text (#FFFFFF) and hover (#854D0E)
- Text Primary: Deep Ink (#0C0A09); Text Secondary: Warm Charcoal (#44403C); Text Muted: Slate Stone (#57534E)
- Typography: IBM Plex Sans (14px inputs/labels) + IBM Plex Sans Arabic (Arabic name field) + IBM Plex Mono (tabular TND inputs)
- Icons: Phosphor regular vector icons (Building, Users, Palette, CurrencyDollar, CheckSquare, Sun, Moon, X), zero emojis

**Page Structure:**
1. **Sticky Drawer Header:** Title ("Ajouter une Nouvelle Salle" / "Modifier la Salle"), subtitle ("Configurez l'identité, la couleur calendrier, les tarifs et les équipements inclus"), Active/Archivée status toggle switch, and close `X` icon button.
2. **Section 1 — Identité & Couleur de la Salle:**
   - 2-column row: "Nom de la Salle (Français) *" (`ex: Grande Salle Impériale`) and "اسم القاعة (العربية)" (`ex: القاعة الكبرى الإمبراطورية`, right-aligned Arabic input)
   - Capacity numeric input (`Capacité max invités *`, e.g., `1000`) + **Curated 8-Swatch Color Picker** (clickable circular swatches with active checkmark ring: `#A16207` Gold, `#1E3A8A` Navy, `#0F766E` Teal, `#9F1239` Burgundy, `#6D28D9` Plum, `#C2410C` Terracotta, `#166534` Olive, `#334155` Slate)
   - Compact bilingual Description inputs (FR & AR).
3. **Section 2 — Grille Tarifaire Complète (4×3 TND Matrix):**
   - Clean bordered table with 3 column headers (`☀ Journée (TND)`, `☾ Nuit (TND)`, `◈ Journée Complète (TND)`) and 4 rows (`Semaine (Dim–Jeu)`, `Week-end (Ven–Sam)`, `Haute Saison`, `Jour Férié`) — each cell contains a crisp right-aligned tabular monospace numeric input (`3 800`, `4 900`, `6 800`, etc.) so ALL 12 prices are visible and editable at once without hiding them behind tabs.
4. **Section 3 — Équipements & Prestations Incluses:**
   - Live counter badge (`7 sélectionnés`)
   - Clean 2-column checkbox card grid of standard Tunisian hall amenities (`Climatisation & Chauffage central`, `Éclairage scénique & LED`, `Sonorisation HD & Micros`, `Scène & Piste lumineuse`, `Cuisine traiteur équipée`, `Suite VIP des mariés`, `Parking gardé & Sécurité`, `Tables, chaises & houssages`, `Vidéoprojecteur & Écran LED`, `Nettoyage avant/après`)
   - Inline "Ajouter un équipement personnalisé" input + dark Obsidian `#1C1917` "+ Ajouter" button.
5. **Sticky Drawer Footer:** Secondary "Annuler" button and primary Antique Brass Gold (#A16207) "Enregistrer la Salle" button with check icon.
```

---

### Screen 13: Settings — High Seasons & Tunisian Public Holidays (`/settings` Tabs 2 & 3 + Add Holiday Form)

```markdown
Match the exact sidebar, compact 60px top bar, colors, and typography of the Executive Dashboard and Paramètres screens. The "Haute Saison & Jours Fériés (TN)" configuration view inside Paramètres, showing multiple configurable seasonal windows on the left and the official Tunisian Public Holidays table with an inline "Ajouter un Jour Férié" form on the right.

**DESIGN SYSTEM (REQUIRED):**
- Platform: Web, Desktop-first
- Theme: Light, Luxury Hospitality + Swiss Clarity
- Background Canvas: Warm Alabaster (#FAFAF9)
- Navigation Sidebar: Obsidian Stone (#1C1917) with `Paramètres` active
- Card Surface: Pure White (#FFFFFF) with 1px Warm Stone border (#D6D3D1) and 14px radius
- Primary CTA: Antique Brass Gold (#A16207) with white text (#FFFFFF)
- Semantic Badges: Deep Emerald (#15803D) tint for `Grégorien Récurrent`, Deep Ochre (#B45309) tint for `Hégirien / Ponctuel`, Mediterranean Navy (#1E3A8A) tint for `Active`
- Typography: IBM Plex Sans + IBM Plex Sans Arabic + IBM Plex Mono (dates)
- Icons: Phosphor regular vector icons (Sun, CalendarCheck, Plus, ArrowCounterClockwise, Trash, PencilSimple), zero emojis

**Page Structure:**
1. **Persistent Sidebar & Compact 60px Top Bar:** Title "Paramètres & Administration", `FR | العربية` switcher, and secondary button "Charger calendrier officiel TN" (with reset icon).
2. **Horizontal Settings Tabs:** `Établissement & Impression` | `Haute Saison & Jours Fériés (12)` [active with Antique Brass underline] | `Équipe & Rôles`.
3. **Two-Column Split Workspace (5 cols + 7 cols):**
   - **Left Column (5 cols) — Périodes Haute Saison:**
     - Card header ("Périodes de Haute Saison") + "+ Ajouter période" button
     - List of configured seasonal windows (e.g., Card 1: "Haute Saison Estivale" • `01 Juin → 31 Août` • Active toggle ON; Card 2: "Saison Printemps & Aïd" • `15 Avril → 10 Mai` • Active toggle OFF) with quick Edit/Delete icons
     - Compact inline form below to add/edit a seasonal window (Nom FR/AR, Début Jour/Mois, Fin Jour/Mois, Active switch, "Enregistrer").
   - **Right Column (7 cols) — Jours Fériés en Tunisie:**
     - Card header ("Jours Fériés & Fêtes Nationales/Religieuses") + Antique Brass Gold "+ Ajouter Jour Férié" button
     - **Expanded Inline Add-Holiday Panel** (Soft Stone #F5F5F4 box with Warm Stone border): fields for "Nom (FR) *" (`ex: Aïd El Fitr`), "الاسم (AR)" (`عيد الفطر`), "Date *" (date picker), "Calendrier" segmented toggle (`Grégorien` | `Hégirien`), Checkbox ("Récurrent chaque année, ex: 20 Mars"), and Cancel / "Ajouter" buttons
     - **Holidays Data Table:** Columns for `Fête / Événement` (French name + subtle Arabic subtitle), `Date` (tabular monospace `01-01`, `03-20`, `07-25`, `2026-06-06`), `Type` pill (`Annuel Récurrent` in Emerald or `Hégirien / Ponctuel` in Ochre), and Edit / Trash icon buttons — listing official Tunisian holidays (Nouvel An, Révolution 14 Jan, Indépendance 20 Mars, Martyrs 9 Avr, Travail 1 Mai, République 25 Juil, Femme 13 Août, Évacuation 15 Oct, Aïd El Fitr, Aïd El Idha).
```

---

### Screen 14: Settings — Staff Accounts & Role Permissions (`/settings` Tab 4 — Admin Only)

```markdown
Match the exact sidebar, compact 60px top bar, colors, and typography of the Paramètres screen. The "Équipe & Rôles" administration view allowing the venue owner (Admin) to view Firebase-authenticated staff accounts, manage active status, and inspect the role-based access control matrix.

**DESIGN SYSTEM (REQUIRED):**
- Platform: Web, Desktop-first
- Theme: Light, Trustworthy Executive Security Console + Luxury Hospitality Palette
- Background Canvas: Warm Alabaster (#FAFAF9)
- Card Surface: Pure White (#FFFFFF) with 1px Warm Stone border (#D6D3D1)
- Primary CTA: Antique Brass Gold (#A16207) with white text (#FFFFFF)
- Role Pills: Admin (`#A16207` Gold tint), Réception (`#0F766E` Teal tint), Comptable (`#1E3A8A` Navy tint)
- Typography: IBM Plex Sans (14px) + IBM Plex Mono (emails, last login)
- Icons: Phosphor regular vector icons (ShieldCheck, UserPlus, Check, Minus, LockSimple), zero emojis

**Page Structure:**
1. **Persistent Sidebar & Compact 60px Top Bar:** Title "Paramètres & Administration", `FR | العربية` switcher, and primary "+ Inviter / Ajouter Membre" button.
2. **Horizontal Settings Tabs:** `Établissement & Impression` | `Haute Saison & Jours Fériés` | `Équipe & Rôles` [active].
3. **Top Security Banner (Compact Info Strip):** Subtle Soft Stone (#F5F5F4) bar with shield icon: "Authentification Firebase (Email/Mot de passe) • Accès base de données protégé par JWT & RLS (aucun accès anonyme)."
4. **Staff Members Table Card:** Columns for `Membre` (Avatar monogram + Name), `Email professionnel`, `Rôle` (Admin / Réception / Comptable pill), `Langue préférée` (`FR` / `العربية`), `Statut` (Active toggle switch), and `Actions` (Modifier rôle / Désactiver).
5. **Role Permissions Matrix Card (Below table):** Clean 4-column comparison table (`Permission` | `Admin` | `Réception` | `Comptable`) with crisp Emerald checkmarks and muted dashes showing permissions across: Créer/Modifier Contrats, Encaisser Acomptes & Chèques, Modifier Tarifs & Salles, Supprimer Contrats, Journal d'Audit & Paramètres.
```

---

### Screen 15: Expenses Tracker (`/expenses` — `Dépenses` in Sidebar)

```markdown
Match the exact sidebar, compact 60px top bar, colors, and typography of the Executive Dashboard and Comptabilité screens. A clean venue expenses and operating costs manager ("Dépenses & Charges") linked optionally to halls or specific events, enabling accurate net profit calculation in TND.

**DESIGN SYSTEM (REQUIRED):**
- Platform: Web, Desktop-first
- Theme: Light, Financial Swiss Precision + Luxury Hospitality Palette
- Background Canvas: Warm Alabaster (#FAFAF9)
- Navigation Sidebar: Obsidian Stone (#1C1917) with `Dépenses` active under `FINANCES`
- Highlight Card: Obsidian Stone (#1C1917) for Total Monthly Expenses
- Standard Cards: Pure White (#FFFFFF) with 1px Warm Stone border (#D6D3D1)
- Primary CTA: Antique Brass Gold (#A16207) with white text (#FFFFFF)
- Typography: IBM Plex Sans (14px) + IBM Plex Mono (single-line tabular TND)
- Icons: Phosphor regular vector icons (Receipt, UsersThree, Lightning, Broom, Wrench, DownloadSimple, Plus), zero emojis

**Page Structure:**
1. **Persistent Sidebar & Compact 60px Top Bar:** Title "Dépenses & Charges", Month/Period selector ("Juillet 2026"), `FR | العربية` switcher, secondary "Exporter CSV" button, and primary Antique Brass Gold "+ Ajouter une Dépense" button.
2. **KPI Summary Row (4 cards):**
   - Dark Obsidian Card: "Total Dépenses (Juillet)" — `8 450 TND` + subtitle `18% du CA mensuel`
   - White Card: "Personnel & Sécurité" — `3 900 TND`
   - White Card: "Nettoyage & Entretien" — `2 150 TND`
   - White Card: "Électricité, Eau & Sous-traitance" — `2 400 TND`.
3. **Filter Strip:** Search input (libellé, fournisseur, contrat), Category dropdown (`Toutes catégories`, `Personnel`, `Sécurité`, `Nettoyage`, `Électricité/Eau`, `Maintenance`, `Décoration/Traiteur`, `Autre`), and Hall filter dropdown (with proper `pe-9` chevron spacing).
4. **Expenses Table:** Date, Catégorie pill, Libellé & Notes, Salle / Contrat lié (colored hall dot or `Général Complexe` + optional clickable `CTR-2026-014` chip), Enregistré par (staff name), Montant (TND in tabular monospace), and Edit / Delete icon buttons.
5. **Inline / Modal Preview ("Nouvelle Dépense"):** Clean modal card with Catégorie, Montant (TND), Date, Salle concernée (optionnel), Contrat lié (optionnel), and Justification/Notes.
```

---

### Screen 16: Record Payment / Refund Modal & Printable Cash Receipt Modal (`Comptabilité` Overlays)

```markdown
Match the exact design system, colors, and typography of the Comptabilité & Chèques screen. A side-by-side showcase of the two key overlays used in Comptabilité: (Left) the "Enregistrer un Versement / Remboursement" modal with conditional Tunisian cheque fields, and (Right) the clean official "Reçu de Caisse Officiel" printable modal with FR/AR toggle.

**DESIGN SYSTEM (REQUIRED):**
- Platform: Web, Desktop-first modals over dimmed Warm Alabaster / Charcoal backdrop
- Theme: Light, Financial Swiss Stationery + Luxury Hospitality Refinement
- Modal Surface: Pure White (#FFFFFF) with 1px Warm Stone border (#D6D3D1) and 16px radius
- Primary CTA: Antique Brass Gold (#A16207) with white text (#FFFFFF)
- Semantic Accents: Deep Emerald (#15803D) for Versement, Crimson (#DC2626) for Remboursement
- Typography: Cormorant Garamond / Amiri (Receipt title) + IBM Plex Sans + IBM Plex Mono (tabular TND, receipt N°, MF)
- Icons: Phosphor regular vector icons (Printer, Money, Bank, CreditCard, X), ZERO emojis anywhere on the receipt

**Page Structure:**
1. **Left Overlay — Modal "Enregistrer un Versement / Remboursement" (520px wide):**
   - Header with title and `X` button
   - Transaction Type segmented switch: `Versement (Encaissement)` [Emerald active] | `Remboursement` [Crimson]
   - Searchable Contract selector (`CTR-2026-014 — Amine Ben Salah • Reste : 2 500 TND`) showing live remaining balance pill
   - 2-column row: Montant (TND) tabular input + Date de paiement
   - Mode de règlement visual pills (`Espèces`, `Chèque` [selected], `Virement`, `Carte TPE`)
   - Conditional Soft Stone (#F5F5F4) **Détails Chèque** box: `N° Chèque` (`784920`), `Banque` (`BIAT`, `STB`, `Amen Bank`, `Attijari`...), `Date d'échéance`, and `Statut` (`En attente` / `Encaissé`)
   - Motif / Notes input + Footer buttons ("Annuler" & primary "Valider & Générer Reçu").
2. **Right Overlay — Modal "Reçu de Caisse Officiel" (460px wide):**
   - Modal top bar: Title ("Reçu de Caisse Officiel"), compact print language toggle (`Français` | `العربية` | `Bilingue`), and `X` close button
   - Clean crisp printable receipt sheet: Centered venue letterhead ("COMPLEXE PALAIS DES FÊTES", address, phone, `MF : 1234567/A/M/000` — text labels only, zero emojis), dashed Warm Stone divider, monospace header (`REÇU N° : REC-2026-041` | `DATE : 12/05/2026`), clean structured key-value table (Client, Tél `+216`, Contrat & Date fête, Salle, Mode de paiement + N° Chèque), prominent bold `MONTANT VERSÉ : 2 500,000 TND` in Emerald monospace, summary row (`Total net`, `Total réglé`, `Reste à régler`), and bottom Signature & Cachet box
   - Footer: Full-width Antique Brass Gold "Imprimer le Reçu" button with printer icon + "Fermer".
```

---

### Screen 17: Add / Edit Client Modal (`Centered Modal` on `/clients`)

```markdown
Match the exact design system, colors, and typography of the Clients CRM screen. A compact, refined centered modal (540px wide) over the dimmed Clients CRM page for adding or editing a Tunisian client profile.

**DESIGN SYSTEM (REQUIRED):**
- Platform: Web, Desktop-first centered dialog (Bottom Sheet on mobile)
- Theme: Light, Luxury Hospitality CRM
- Modal Surface: Pure White (#FFFFFF) with 1px Warm Stone border (#D6D3D1) and 16px radius
- Primary CTA: Antique Brass Gold (#A16207) with white text (#FFFFFF)
- Typography: IBM Plex Sans (14px) + IBM Plex Mono (`+216` phones and 8-digit CIN)
- Icons: Phosphor regular vector icons (UserPlus, Phone, IdentificationCard, MapPin, X), zero emojis

**Page Structure:**
1. **Modal Header:** Title ("Nouveau Client" / "Modifier la Fiche Client"), subtitle ("Renseignez les coordonnées utilisées sur les contrats officiels"), and `X` close button.
2. **Form Fields:**
   - Full-width "Nom & Prénom *" (`ex: M. Amine Ben Salah`)
   - 2-column row: "Téléphone Principal (Tunisie) *" (`+216 98 123 456`) and "Téléphone Secondaire" (`+216 22 310 445`)
   - 2-column row: "N° CIN (8 chiffres)" (`08412904`) and "Adresse Email" (`client@email.tn`)
   - Full-width "Adresse" (`14 Avenue Habib Bourguiba, La Marsa, Tunis`)
   - "Notes internes (équipe uniquement)" textarea
3. **Modal Footer:** "Annuler" button and primary Antique Brass Gold "Enregistrer le Client" button.
```

---

### Screen 18: Add / Edit Expense Modal (`Centered Modal` on `/expenses` — Bottom Sheet on Mobile)

```markdown
Match the exact design system, colors, and typography of the Dépenses & Charges screen. A clean centered modal dialog (540px wide) over the dimmed Dépenses & Charges page for recording or editing a venue operating or event-linked expense in TND.

**DESIGN SYSTEM (REQUIRED):**
- Platform: Web, Desktop-first centered modal overlay (Bottom Sheet on mobile) over dimmed #0C0A09/45 backdrop
- Theme: Light, Financial Swiss Clarity + Luxury Hospitality Palette
- Modal Surface: Pure White (#FFFFFF) with 1px Warm Stone border (#D6D3D1) and 16px radius
- Primary CTA: Antique Brass Gold (#A16207) with white text (#FFFFFF) and hover (#854D0E)
- Text Primary: Deep Ink (#0C0A09); Text Secondary: Warm Charcoal (#44403C); Text Muted: Slate Stone (#57534E)
- Typography: IBM Plex Sans (14px inputs/labels) + IBM Plex Mono (tabular TND amount and date)
- Icons: Phosphor regular vector icons (Receipt, CalendarBlank, Building, FileText, Paperclip, X), zero emojis

**Page Structure:**
1. **Modal Header:** Title ("Ajouter une Dépense" / "Modifier la Dépense"), subtitle ("Enregistrez une charge générale du complexe ou liée à un événement"), and `X` close button.
2. **Form Fields:**
   - **Catégorie de dépense *:** Visual selectable pill chips or clean select (`Personnel`, `Sécurité`, `Nettoyage`, `Électricité & Eau`, `Maintenance`, `Traiteur / Sous-traitance`, `Décoration`, `Autre`)
   - **2-Column Row:** "Montant (TND) *" (prominent tabular monospace input, e.g., `1 250,000 TND`) and "Date de la dépense *" (date picker)
   - **Libellé / Fournisseur *:** Text input (`ex: Équipe agents de sécurité — Soirée Mariage`)
   - **Imputation (2-Column Optional Select Row inside a Soft Stone #F5F5F4 box):**
     - "Salle concernée" dropdown (`Général Complexe` or specific Hall with colored dot)
     - "Contrat lié (optionnel)" searchable dropdown (`Aucun` or `CTR-2026-014 — Amine Ben Salah`)
   - **Mode de règlement:** Compact segmented pills (`Espèces Caisse`, `Chèque`, `Virement`, `Carte`)
   - **Notes & Justificatif:** Compact notes textarea + subtle dashed receipt/invoice attachment dropzone ("Joindre facture / reçu — PDF ou photo, optionnel").
3. **Modal Footer:** Secondary "Annuler" button and primary Antique Brass Gold (#A16207) "Enregistrer la Dépense" button.
```

---

💡 **Workflow Tip:** Keep [`design-system/manage-salle/MASTER.md`](file:///F:/manage_salle_project/design-system/manage-salle/MASTER.md) as the global reference for both Google Stitch and every React component. If a specific page needs intentional deviations later, add a focused override file in `design-system/manage-salle/pages/<page-name>.md`.
