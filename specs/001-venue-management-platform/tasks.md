# Tasks: Bilingual Celebration Hall Management Platform ("Dar El Fête")

**Feature Directory:** `specs/001-venue-management-platform`
**Inputs:** [`plan.md`](plan.md), [`spec.md`](spec.md), [`data-model.md`](data-model.md), [`research.md`](research.md), [`contracts/supabase-rls-and-rpc.md`](contracts/supabase-rls-and-rpc.md), [`contracts/ui-and-i18n-contracts.md`](contracts/ui-and-i18n-contracts.md), [`quickstart.md`](quickstart.md)
**Mandatory UI Workflow (per `AGENTS.md`):** Every UI screen/modal/drawer MUST run `/stitch-analyze-screen` before coding and `/verify-implementation` after coding. Never hand-draw `<svg>` icons — strictly use `stitch_screens/extracted_icons/` / `@phosphor-icons/react`.

---

## Format Legend
- `[P]` = Can run in parallel (touches independent files, no dependency on incomplete tasks in same phase)
- `[US1]`–`[US8]` = Maps directly to User Stories 1–8 in `spec.md`

---

## Phase 1: Setup (Project Initialization)

- [X] T001 Initialize Vite + React 19 + TypeScript project and install core dependencies (`react-router-dom`, `@tanstack/react-query`, `firebase`, `@supabase/supabase-js`, `zod`, `react-hook-form`, `@hookform/resolvers`, `@phosphor-icons/react`, `i18next`, `react-i18next`, `recharts`, `date-fns`, `tailwindcss`, `@tailwindcss/vite`, `vitest`, `@testing-library/react`, `jsdom`) in `package.json`
- [X] T002 [P] Configure strict TypeScript (`"strict": true`, `"noUncheckedIndexedAccess": true`, `@/*` alias) and Vite + Vitest config in `tsconfig.json` and `vite.config.ts`
- [X] T003 [P] Create `.env.example`, `.gitignore` (excluding `.env.local` and Firebase service account JSONs), and bilingual `<html lang="fr" dir="ltr">` entry in `index.html`
- [X] T004 [P] Define Tailwind v4 `@theme` design tokens (surfaces, WCAG AA colors, 8 hall swatches, IBM Plex + Cormorant Garamond + Amiri fonts, 8px spacing, radii, motion tokens, `scroll-padding-top`, and `@media print` A4/Receipt rules) from `dar_el_f_te_design_system.md` in `src/index.css`
- [X] T005 [P] Copy static login brand photo from `stitch_screens/stitch_screens/connexion_dar_el_f_te/images/` to `public/images/` and custom extracted SVGs from `stitch_screens/extracted_icons/custom_svgs/` to `src/assets/icons/`

---

## Phase 2: Foundational (Blocking Prerequisites — Must Complete Before User Stories)

**Purpose:** Zero-anon Supabase PostgreSQL schema/RLS, Firebase Auth + Supabase JWT wiring, pure financial/pricing/overlap engines with Vitest coverage, i18n scaffolding, and reusable RTL-safe UI primitives.

### Database Migrations & Security Lockdown
- [X] T006 Create zero-anon lockdown migration (`REVOKE ALL` on schema, tables, sequences, functions from `anon`; `ALTER DEFAULT PRIVILEGES`; `GRANT USAGE` to `authenticated`) in `supabase/migrations/001_lockdown_anon.sql`
- [X] T007 Create normalized 14-table schema migration enforcing all canonical field types, `CHECK` constraints, `UNIQUE` constraints, indexes, and `ON DELETE RESTRICT` foreign keys per `data-model.md` (`staff_profiles.firebase_uid`, `staff_profiles.full_name`, `staff_profiles.email`, `staff_profiles.app_role`, `staff_profiles.preferred_lang`, `staff_profiles.is_active`, `venue_settings.id`, `venue_settings.name`, `venue_settings.address`, `venue_settings.phone`, `venue_settings.contract_prefix`, `venue_settings.receipt_prefix`, `halls.name`, `halls.capacity`, `halls.color_hex`, `halls.is_active`, `halls.sort_order`, `amenities.name`, `amenities.icon_key`, `hall_amenities.hall_id`, `hall_amenities.amenity_id`, `hall_rate_cards.hall_id`, `hall_rate_cards.tier`, `hall_rate_cards.time_slot`, `hall_rate_cards.price_millimes`, `seasons.name`, `seasons.start_month`, `seasons.start_day`, `seasons.end_month`, `seasons.end_day`, `seasons.is_active`, `holidays.name`, `holidays.holiday_date`, `holidays.month_day`, `holidays.is_recurring`, `holidays.calendar_type`, `clients.full_name`, `clients.phone`, `clients.created_by`, `bookings.reference_code`, `bookings.hall_id`, `bookings.client_id`, `bookings.event_date`, `bookings.time_slot`, `bookings.event_type`, `bookings.guest_count`, `bookings.applied_tier`, `bookings.base_price_millimes`, `bookings.extras_total_millimes`, `bookings.discount_millimes`, `bookings.total_price_millimes`, `bookings.status`, `bookings.created_by`, `booking_extras.booking_id`, `booking_extras.label`, `booking_extras.quantity`, `booking_extras.unit_price_millimes`, `payments.receipt_number`, `payments.booking_id`, `payments.tx_type`, `payments.amount_millimes`, `payments.method`, `payments.check_number`, `payments.bank_name`, `payments.check_due_date`, `payments.check_status`, `payments.payment_date`, `payments.recorded_by`, `expenses.hall_id`, `expenses.booking_id`, `expenses.category`, `expenses.label`, `expenses.amount_millimes`, `expenses.payment_method`, `expenses.expense_date`, `expenses.receipt_url`, `expenses.recorded_by`, `audit_logs.actor_uid`, `audit_logs.entity_type`, `audit_logs.entity_id`, `audit_logs.action`, `audit_logs.created_at`) in `supabase/migrations/002_schema.sql`
- [X] T008 Create atomic slot-overlap trigger (`trg_bookings_prevent_overlap` with `pg_advisory_xact_lock` raising `P0001` `BOOKING_SLOT_CONFLICT`), refund cap trigger (`trg_payments_validate_refund` raising `P0002` `REFUND_EXCEEDS_PAID`), sequential `CTR-YYYY-XXXX` / `REC-YYYY-XXXX` generators, and audit logging triggers per `data-model.md` in `supabase/migrations/003_overlap_and_sequences.sql`
- [X] T009 Create `public.current_firebase_uid()` (`auth.jwt()->>'sub'`), `public.is_active_staff()`, `public.current_app_role()`, `bookings_with_balance` view (`security_invoker = true`), per-role `TO authenticated` RLS policies across all 14 tables, and private `expense-receipts` Storage bucket RLS per `contracts/supabase-rls-and-rpc.md` in `supabase/migrations/004_views_and_rls.sql`
- [X] T010 Create initial seed migration (default `venue_settings`, standard Tunisian bilingual `amenities`, official recurring Gregorian Tunisian `holidays`, default summer `seasons`, and sample starter `halls` + `hall_rate_cards`) in `supabase/migrations/005_seed_defaults.sql`

### Core TypeScript Clients, Types & Pure Engines
- [X] T011 [P] Define strict TypeScript domain types matching all 14 tables and `bookings_with_balance` view in `src/types/database.ts`
- [X] T012 [P] Implement Firebase Auth Web SDK wrapper (`signInWithEmailAndPassword`, `signOut`, `sendPasswordResetEmail`, `onIdTokenChanged`, token claim inspection) in `src/lib/firebase.ts`
- [X] T013 [P] Implement Supabase client using official Firebase Third-Party Auth `accessToken` callback (never calling `supabase.auth.*`) and TanStack Query key factory in `src/lib/supabase.ts` and `src/lib/queryKeys.ts`
- [X] T014 [P] Implement integer millimes helpers (`tndToMillimes`, `millimesToTnd`, `formatMillimes` supporting `fr-TN` `TND` & `ar-TN-u-nu-latn` `د.ت`) and unit tests in `src/utils/currency.ts` and `src/utils/currency.test.ts`
- [X] T015 [P] Implement pure `calculateHallPrice()` engine (`HOLIDAY > HIGH_SEASON > WEEKEND > NORMAL`, single-month & cross-year season boundaries, Hijri/Gregorian holidays, explicit `FULL_DAY` lookup) per `contracts/ui-and-i18n-contracts.md` and unit tests in `src/utils/pricing.ts` and `src/utils/pricing.test.ts`
- [X] T016 [P] Implement pure `hasSlotOverlap()` mirror helper + RFC-4180 formula-safe CSV exporter and unit tests in `src/utils/slots.ts`, `src/utils/slots.test.ts`, and `src/utils/csv.ts`

### Reusable RTL-Safe UI Primitives & i18n Core
- [X] T017 [P] Set up `i18next` + `react-i18next` with `<html lang dir>` sync and base `common.json` namespaces in `src/i18n/index.ts`, `src/i18n/locales/fr/common.json`, and `src/i18n/locales/ar/common.json`
- [X] T018 [P] Build RTL-safe core UI primitives (`Button`, `Badge`, `Input`, `Select` with `pe-9`, `BiDiText` with `dir="ltr" tabular-nums whitespace-nowrap`, `EmptyState`, `Skeleton`, `Toast`) using `@phosphor-icons/react` and logical classes in `src/components/ui/`
- [X] T019 [P] Build responsive single-page overlay primitives (`Modal` = Desktop centered dialog -> Mobile bottom sheet; `Drawer` = Desktop end-side slide-over -> Mobile bottom sheet; `ConfirmDialog` replacing `alert()`/`confirm()` with focus trap & `Escape` close) in `src/components/ui/Modal.tsx`, `src/components/ui/Drawer.tsx`, and `src/components/ui/ConfirmDialog.tsx`

---

## Phase 3: [US1] Staff Authentication & Role-Based Access Control (Priority: P1)

**Goal:** Enforce authenticated Email/Password sign-in via Firebase with `{ role: 'authenticated', app_role }` JWT claims, zero anonymous Supabase requests, role-protected navigation, and admin staff provisioning.
**Independent Test:** Visit `/dashboard` signed out (redirects to `/login`, 0 Supabase calls); sign in as `admin`, `reception`, and `accountant` and confirm allowed/blocked UI & RLS actions; verify unauthenticated REST call returns 401/403.

- [X] T020 [US1] Run `/stitch-analyze-screen` on `stitch_screens/stitch_screens/connexion_dar_el_f_te/code.html` and save DOM blueprint to `specs/001-venue-management-platform/stitch-analysis/login.md`
- [X] T021 [P] [US1] Create French and Arabic auth translation namespaces in `src/i18n/locales/fr/auth.json` and `src/i18n/locales/ar/auth.json`
- [X] T022 [P] [US1] Implement local Admin staff-provisioning CLI script (`scripts/create-staff.ts`) setting Firebase custom claims (`role: 'authenticated'`, `app_role`) and upserting `staff_profiles` (`data-model.md`: `staff_profiles.firebase_uid`, `staff_profiles.full_name`, `staff_profiles.email`, `staff_profiles.app_role`, `staff_profiles.preferred_lang`, `staff_profiles.is_active`) per `contracts/supabase-rls-and-rpc.md`
- [X] T023 [US1] Implement `AuthContext`, `useAuth`, and `AuthGate` (verifies Firebase session, `claims.role === 'authenticated'`, and active `staff_profiles` row before enabling any TanStack Query) in `src/features/auth/AuthContext.tsx` and `src/app/AuthGate.tsx`
- [X] T024 [US1] Implement Staff Login page (split brand showcase + Email/Password form + password reset + `FR | العربية` toggle, no public signup) with Zod validation in `src/features/auth/LoginPage.tsx`
- [X] T025 [US1] Implement protected `Router` with role guards (`admin` / `reception` / `accountant`), `AppShell` (Obsidian Stone sidebar, 60px top bar, `⌘K` global search, user role badge, sign-out), and root `App.tsx` in `src/app/Router.tsx`, `src/app/AppShell.tsx`, and `src/app/App.tsx`
- [X] T026 [US1] Run `/verify-implementation` on `src/features/auth/LoginPage.tsx` against `stitch_screens/stitch_screens/connexion_dar_el_f_te/code.html` and fix any findings

---

## Phase 4: [US2] Instant Bilingual French (LTR) & Arabic (RTL) Experience (Priority: P1)

**Goal:** Enable instant `FR | العربية` switching across every page and overlay with automatic RTL mirroring, `staff_profiles.preferred_lang` persistence, Western digits (`0–9`), and verified zero-key-drift parity between `fr` and `ar`.
**Independent Test:** Toggle `FR | العربية` on Login and AppShell; verify `<html lang dir>` updates, sidebar flips right, directional icons flip, phone/TND BiDi stays intact, and preference persists across sign-out/sign-in.

- [X] T027 [US2] Run `/stitch-analyze-screen` on root Arabic RTL dashboard `stitch_screens/stitch_screens/code.html` and save RTL blueprint to `specs/001-venue-management-platform/stitch-analysis/dashboard-rtl.md`
- [X] T028 [US2] Implement `LanguageSwitcher` (`FR | العربية` pill) persisting choice to `localStorage`, `<html lang dir>`, and `staff_profiles.preferred_lang` (`data-model.md`: `staff_profiles.preferred_lang`) in `src/components/ui/LanguageSwitcher.tsx`
- [X] T029 [P] [US2] Implement bilingual helper utilities (`getLocalizedField(fr, ar, lang)` and `formatDateLocalized(date, lang)`) in `src/utils/i18nHelpers.ts`
- [X] T030 [P] [US2] Add automated Vitest i18n key-parity test guaranteeing 100% matching keys across all `src/i18n/locales/fr/*.json` and `src/i18n/locales/ar/*.json` files in `src/i18n/i18n.test.ts`

---

## Phase 5: [US3] Multi-Hall Resource Planning & Double-Booking Prevention (Priority: P1)

**Goal:** Deliver the color-coded Multi-Hall Planning Calendar (Month Grid + Hall Timeline view + Day Availability Inspector) displaying `DAY` / `NIGHT` / `FULL_DAY` slots distinctly and routing quick `+ Réserver` / `Voir contrat` clicks into `/bookings`.
**Independent Test:** View bookings across 4 halls with unique colors; inspect a date with both `DAY` and `NIGHT` bookings in the same hall; confirm `FULL_DAY` blocks both slots; click `+ Réserver` to launch `/bookings?action=new&date=...&hall=...`.

- [X] T031 [US3] Run `/stitch-analyze-screen` on `stitch_screens/stitch_screens/planning_des_salles_complexe_palais_des_f_tes/code.html` and save DOM blueprint to `specs/001-venue-management-platform/stitch-analysis/calendar.md`
- [X] T032 [P] [US3] Create French and Arabic calendar translation namespaces in `src/i18n/locales/fr/calendar.json` and `src/i18n/locales/ar/calendar.json`
- [X] T033 [P] [US3] Create calendar data query hook fetching active `halls` (`data-model.md`: `halls.color_hex`, `halls.is_active`), `seasons`, `holidays`, and month `bookings` (`data-model.md`: `bookings.event_date`, `bookings.time_slot`, `bookings.status`) in `src/features/calendar/useCalendarData.ts`
- [X] T034 [US3] Implement `MonthGrid`, `HallTimelineView`, `DayAvailabilityPanel` (showing separate `DAY` & `NIGHT` slot rows per hall plus `FULL_DAY` span), and `CalendarPage` synced with `?view=&month=&date=` in `src/features/calendar/`
- [X] T035 [US3] Run `/verify-implementation` on `src/features/calendar/CalendarPage.tsx` against `stitch_screens/stitch_screens/planning_des_salles_complexe_palais_des_f_tes/code.html` and fix any findings

---

## Phase 6: [US4] Single-Page Contracts Management, Automated Pricing & Extras (Priority: P1)

**Goal:** Build the single-page `/bookings` workspace with search/filter/pagination, in-page **Create/Edit Contract Wide Modal** (live pricing engine, light availability calendar, itemized extras, discount, initial deposit, atomic conflict handling), and in-page **Contract Detail Slide-Over Drawer** with status transitions.
**Independent Test:** Filter `/bookings`, open `+ Nouveau Contrat` modal, create contract with extras + discount + deposit (confirming `CTR-YYYY-XXXX` & `REC-YYYY-XXXX` creation and `CONFIRMED` status), open Detail Drawer, edit contract, and test `BOOKING_SLOT_CONFLICT` rejection — all without leaving `/bookings`.

- [X] T036 [P] [US4] Run `/stitch-analyze-screen` on `stitch_screens/stitch_screens/r_servations_contrats_complexe_palais_des_f_tes/code.html` and save blueprint to `specs/001-venue-management-platform/stitch-analysis/bookings-list.md`
- [X] T037 [P] [US4] Run `/stitch-analyze-screen` on `stitch_screens/stitch_screens/nouveau_contrat_complexe_palais_des_f_tes/code.html` and save blueprint to `specs/001-venue-management-platform/stitch-analysis/booking-form-modal.md`
- [X] T038 [P] [US4] Run `/stitch-analyze-screen` on `stitch_screens/stitch_screens/d_tail_contrat_ctr_2026_014_complexe_palais_des_f_tes/code.html` and save blueprint to `specs/001-venue-management-platform/stitch-analysis/booking-detail-drawer.md`
- [X] T039 [P] [US4] Create French and Arabic bookings translation namespaces in `src/i18n/locales/fr/bookings.json` and `src/i18n/locales/ar/bookings.json`
- [X] T040 [P] [US4] Create Zod booking/extras schemas enforcing `data-model.md` constraints (`bookings.hall_id`, `bookings.client_id`, `bookings.event_date`, `bookings.time_slot`, `bookings.event_type`, `bookings.guest_count`, `bookings.applied_tier`, `bookings.base_price_millimes`, `bookings.extras_total_millimes`, `bookings.discount_millimes`, `bookings.total_price_millimes`, `bookings.status`, `booking_extras.label`, `booking_extras.quantity`, `booking_extras.unit_price_millimes`) and TanStack Query CRUD hooks (querying `bookings_with_balance`, handling `P0001` `BOOKING_SLOT_CONFLICT`, writing `audit_logs`) in `src/features/bookings/bookings.schema.ts` and `src/features/bookings/useBookings.ts`
- [X] T041 [US4] Implement `BookingFilters`, `BookingsTable` (single-line tabular TND, payment progress bars, quick View/Edit/Print actions, pagination), and `BookingsPage` with URL query sync (`?action=new`, `?edit=`, `?contract=`) in `src/features/bookings/`
- [X] T042 [US4] Implement `BookingExtrasEditor`, `InlineAvailabilityCalendar` (light calm grid using `hasSlotOverlap()`), and `BookingFormModal` (Desktop Wide Modal -> Mobile Bottom Sheet, inline quick-create client, live sticky `calculateHallPrice()` summary, optional initial deposit with conditional Cheque fields) in `src/features/bookings/components/`
- [X] T043 [US4] Implement `BookingDetailDrawer` (Desktop End Slide-Over -> Mobile Bottom Sheet: summary strip, client card, pricing & extras table, payments timeline, status actions, cancel confirmation dialog, and Print A4 preview trigger) in `src/features/bookings/components/BookingDetailDrawer.tsx`
- [X] T044 [US4] Run `/verify-implementation` on `BookingsPage.tsx`, `BookingFormModal.tsx`, and `BookingDetailDrawer.tsx` against their 3 Stitch `code.html` exports and fix any findings

---

## Phase 7: [US5] Payments Cashbook, Post-Dated Cheque Tracking & Official Printable Documents (Priority: P1)

**Goal:** Deliver the Accounting & Cheques workspace (`/payments`) with live treasury KPIs, Cheque maturity tracker (`PENDING` / `CLEARED` / `BOUNCED`), Refunds, CSV export, and XSS-safe React Print Views for **A4 Contrat de Location** and **Reçu de Caisse Officiel** in FR, AR, and Bilingual modes.
**Independent Test:** Record cash + post-dated cheque payments, mark cheque `BOUNCED` and verify contract balance & treasury KPI update immediately, record a partial refund, export CSV, and print both A4 Contract and Cash Receipt containing `<script>alert(1)</script>` safely escaped in FR/AR/Bilingual modes.

- [X] T045 [P] [US5] Run `/stitch-analyze-screen` on `stitch_screens/stitch_screens/comptabilit_caisse_ch_ques_complexe_palais_des_f_tes/code.html` and save blueprint to `specs/001-venue-management-platform/stitch-analysis/payments.md`
- [X] T046 [P] [US5] Run `/stitch-analyze-screen` on `stitch_screens/stitch_screens/modales_versement_re_u_officiel_complexe_palais_des_f_tes/code.html` and save blueprint to `specs/001-venue-management-platform/stitch-analysis/payment-modals.md`
- [X] T047 [P] [US5] Create French and Arabic payments & print translation namespaces in `src/i18n/locales/fr/payments.json`, `src/i18n/locales/ar/payments.json`, `src/i18n/locales/fr/print.json`, and `src/i18n/locales/ar/print.json`
- [X] T048 [P] [US5] Create Zod payment/refund/cheque schema enforcing `data-model.md` constraints (`payments.booking_id`, `payments.tx_type`, `payments.amount_millimes`, `payments.method`, `payments.check_number`, `payments.bank_name`, `payments.check_due_date`, `payments.check_status`, `payments.payment_date`, `payments.recorded_by`) and TanStack Query hooks (handling `P0002` `REFUND_EXCEEDS_PAID` and invalidating `bookings_with_balance`) in `src/features/payments/payments.schema.ts` and `src/features/payments/usePayments.ts`
- [X] T049 [US5] Implement safe React print components `PrintableContractA4.tsx` (venue letterhead, MF, client CIN, extras, totals, terms, signatures) and `PrintableCashReceipt.tsx` (`MONTANT VERSÉ`, zero emojis, zero `document.write()`) supporting `Français` | `العربية` | `Bilingue` in `src/components/print/`
- [X] T050 [US5] Implement `PaymentKpiRow`, `PaymentsLedgerTable`, `ChequesTrackerTable` (inline status updates `PENDING -> CLEARED / BOUNCED`), `PaymentFormModal`, `ReceiptPreviewModal`, CSV export, and `PaymentsPage` (and wire `PrintableContractA4` + `PaymentFormModal` inside `BookingDetailDrawer`) in `src/features/payments/`
- [X] T051 [US5] Run `/verify-implementation` on `PaymentsPage.tsx`, `PaymentFormModal.tsx`, and `ReceiptPreviewModal.tsx` against their Stitch `code.html` exports and fix any findings

---

## Phase 8: [US6] Client CRM Directory & History (Priority: P2)

**Goal:** Deliver the master-detail Clients CRM page (`/clients`) with `+216`/CIN search, unpaid-balance filter, client history panel, `+ Nouvelle Réservation pour ce client` pre-fill link, and in-page Add/Edit Client Modal.
**Independent Test:** Create a client with CIN and 2 phones via modal, filter by unpaid balance, inspect booking history and aggregate spend in the detail panel, and click `+ Nouvelle Réservation pour ce client`.

- [X] T052 [P] [US6] Run `/stitch-analyze-screen` on `stitch_screens/stitch_screens/clients_contacts_complexe_palais_des_f_tes/code.html` and save blueprint to `specs/001-venue-management-platform/stitch-analysis/clients.md`
- [X] T053 [P] [US6] Run `/stitch-analyze-screen` on `stitch_screens/stitch_screens/nouveau_client_modale_complexe_palais_des_f_tes/code.html` and save blueprint to `specs/001-venue-management-platform/stitch-analysis/client-modal.md`
- [X] T054 [P] [US6] Create French and Arabic clients translation namespaces in `src/i18n/locales/fr/clients.json` and `src/i18n/locales/ar/clients.json`
- [X] T055 [P] [US6] Create Zod client schema (`data-model.md`: `clients.full_name`, `clients.phone`, `clients.created_by`, optional 8-digit `clients.cin`) and TanStack Query hooks (aggregating bookings count, total billed, balance due per client) in `src/features/clients/clients.schema.ts` and `src/features/clients/useClients.ts`
- [X] T056 [US6] Implement `ClientsTable`, `ClientProfilePanel`, `ClientFormModal` (Desktop Centered Modal -> Mobile Bottom Sheet), and `ClientsPage` in `src/features/clients/`
- [X] T057 [US6] Run `/verify-implementation` on `ClientsPage.tsx` and `ClientFormModal.tsx` against their Stitch `code.html` exports and fix any findings

---

## Phase 9: [US7] Venue Configuration, Halls, 4×3 Rate Cards, Seasons & Tunisian Holidays (Priority: P2)

**Goal:** Enable Admins to configure bilingual venue identity + print headers, manage halls with 8 curated colors, explicit 4×3 rate cards, amenities, and safe archiving, configure multiple seasonal windows, maintain Gregorian/Hijri Tunisian holidays, and manage staff roles.
**Independent Test:** Edit venue identity (previewing FR/AR header), create a hall with a distinct color and 12 explicit rates, archive a hall linked to a booking (confirming history stays intact), add a Hijri holiday and single-month season, and deactivate a staff member.

- [X] T058 [P] [US7] Run `/stitch-analyze-screen` on `stitch_screens/stitch_screens/salles_grille_tarifaire_complexe_palais_des_f_tes/code.html` and `diteur_de_salle_complexe_palais_des_f_tes/code.html` and save blueprints to `specs/001-venue-management-platform/stitch-analysis/halls.md` and `hall-editor-drawer.md`
- [X] T059 [P] [US7] Run `/stitch-analyze-screen` on `stitch_screens/stitch_screens/param_tres_administration_complexe_palais_des_f_tes/code.html`, `haute_saison_jours_f_ri_s_tn_complexe_palais_des_f_tes/code.html`, and `quipe_r_les_complexe_palais_des_f_tes/code.html` and save blueprints to `specs/001-venue-management-platform/stitch-analysis/settings-*.md`
- [X] T060 [P] [US7] Create French and Arabic halls & settings translation namespaces in `src/i18n/locales/fr/halls.json`, `src/i18n/locales/ar/halls.json`, `src/i18n/locales/fr/settings.json`, and `src/i18n/locales/ar/settings.json`
- [X] T061 [P] [US7] Create Zod schemas and TanStack Query hooks for `halls` + `hall_rate_cards` + `amenities` + `hall_amenities` (`data-model.md`: `halls.name`, `halls.capacity`, `halls.color_hex`, `halls.is_active`, `halls.sort_order`, `hall_rate_cards.tier`, `hall_rate_cards.time_slot`, `hall_rate_cards.price_millimes`, `amenities.name`, `amenities.icon_key`) in `src/features/halls/halls.schema.ts` and `src/features/halls/useHalls.ts`
- [X] T062 [P] [US7] Create Zod schemas and TanStack Query hooks for `venue_settings`, `seasons`, `holidays`, and `staff_profiles` (`data-model.md`: `venue_settings.id`, `venue_settings.name`, `venue_settings.address`, `venue_settings.phone`, `venue_settings.contract_prefix`, `venue_settings.receipt_prefix`, `seasons.start_month`, `seasons.start_day`, `seasons.end_month`, `seasons.end_day`, `seasons.is_active`, `holidays.holiday_date`, `holidays.month_day`, `holidays.is_recurring`, `holidays.calendar_type`, `staff_profiles.app_role`, `staff_profiles.is_active`) in `src/features/settings/settings.schema.ts` and `src/features/settings/useSettings.ts`
- [X] T063 [US7] Implement `HallCard` (2-col grid, 4×3 tabular TND matrix, compact 5-chip amenities + `+N`), `HallEditorDrawer` (Desktop End Slide-Over -> Mobile Bottom Sheet, bilingual fields, 8-swatch picker, 4×3 numeric matrix, amenities checklist + custom input, archive toggle), and `HallsPage` in `src/features/halls/`
- [X] T064 [US7] Implement `VenueIdentityTab` (with live FR/AR document header preview), `SeasonsHolidaysTab` (multi-season manager + Tunisian holidays table + inline Add Holiday Gregorian/Hijri form + Reset TN defaults), `StaffRolesTab` (Admin staff table + active toggles + permissions matrix), and `SettingsPage` in `src/features/settings/`
- [X] T065 [US7] Run `/verify-implementation` on `HallsPage.tsx`, `HallEditorDrawer.tsx`, and `SettingsPage.tsx` (all 3 tabs) against their 5 Stitch `code.html` exports and fix any findings

---

## Phase 10: [US8] Operating Expenses & Live Executive Dashboard (Priority: P2)

**Goal:** Deliver the Operating Expenses manager (`/expenses`) with private invoice attachment uploads and the live Executive Dashboard (`/dashboard`) computing real KPIs, 6-month Revenue vs. Collected vs. Expenses charts, distinct-color Hall Donut chart, and Cheque/Unpaid alerts for the real current date and selected period.
**Independent Test:** Record expenses (one with an uploaded PDF/image in private `expense-receipts` Storage), verify signed URL download works for authenticated staff only, open `/dashboard`, switch months, and confirm all KPIs, charts, upcoming events, and 7-day cheque alerts reflect live DB records accurately.

- [X] T066 [P] [US8] Run `/stitch-analyze-screen` on `stitch_screens/stitch_screens/d_penses_charges_complexe_palais_des_f_tes/code.html` and `ajouter_une_d_pense_modale_complexe_palais_des_f_tes/code.html` and save blueprints to `specs/001-venue-management-platform/stitch-analysis/expenses.md` and `expense-modal.md`
- [X] T067 [P] [US8] Run `/stitch-analyze-screen` on `stitch_screens/stitch_screens/tableau_de_bord_complexe_palais_des_f_tes/code.html` and save blueprint to `specs/001-venue-management-platform/stitch-analysis/dashboard.md`
- [X] T068 [P] [US8] Create French and Arabic expenses & dashboard translation namespaces in `src/i18n/locales/fr/expenses.json`, `src/i18n/locales/ar/expenses.json`, `src/i18n/locales/fr/dashboard.json`, and `src/i18n/locales/ar/dashboard.json`
- [X] T069 [P] [US8] Create Zod expense schema (`data-model.md`: `expenses.hall_id`, `expenses.booking_id`, `expenses.category`, `expenses.label`, `expenses.amount_millimes`, `expenses.payment_method`, `expenses.expense_date`, `expenses.receipt_url`, `expenses.recorded_by`) and TanStack Query hooks including private `expense-receipts` Storage upload & signed-URL fetch in `src/features/expenses/expenses.schema.ts` and `src/features/expenses/useExpenses.ts`
- [X] T070 [US8] Implement `ExpenseKpiRow`, `ExpensesTable`, `ExpenseFormModal` (Desktop Centered Modal -> Mobile Bottom Sheet, category chips, hall/contract imputation, payment method pills, private invoice dropzone), CSV export, and `ExpensesPage` in `src/features/expenses/`
- [X] T071 [US8] Implement `useDashboardMetrics` (live current date, period selector, 6-month revenue/collected/expenses series, slot-accurate occupancy rate, distinct-color hall distribution, upcoming events, 7-day maturing cheques & unpaid alerts) and `DashboardPage` with `recharts` in `src/features/dashboard/`
- [X] T072 [US8] Run `/verify-implementation` on `ExpensesPage.tsx`, `ExpenseFormModal.tsx`, and `DashboardPage.tsx` (in both FR LTR and AR RTL) against their Stitch `code.html` exports and fix any findings

---

## Phase 11: Polish, Security Hardening & End-to-End Verification

- [X] T073 Implement global `⌘K` Command Search modal inside `src/app/AppShell.tsx` searching across clients, contracts (`CTR-`), `+216` phones, and halls
- [X] T074 Audit all `src/` files for zero hardcoded UI strings, zero physical directional Tailwind classes (`ml-*`/`mr-*`/`pl-*`/`pr-*`/`left-*`/`right-*`/`text-left`/`text-right`), zero hand-drawn inline `<svg>` icons, zero emojis, zero `document.write()`/`alert()`/`confirm()`, and zero `supabase.auth.*` calls
- [X] T075 Execute `npx tsc --noEmit`, `npm run test` (all millimes, pricing, overlap, and i18n key-parity suites), and `npm run build` in `F:\manage_salle_project` and resolve any errors
- [X] T076 Run all 8 end-to-end validation scenarios from `specs/001-venue-management-platform/quickstart.md` (Zero-Anon REST check, RBAC roles, atomic `FULL_DAY` conflict, pricing/millimes, bounced cheque + refund, FR LTR & AR RTL desktop + 390px mobile, XSS-safe bilingual print preview, Stitch verification)

---

## Dependencies & Execution Order

```text
Phase 1 (Setup: T001–T005)
   │
   ▼
Phase 2 (Foundational: T006–T019 — DB Migrations, Auth/Supabase Clients, Engines, UI Primitives)
   │
   ├──► Phase 3 [US1]: Auth, AppShell & RBAC (T020–T026)  ──► MVP Milestone 1
   │       │
   │       ├──► Phase 4 [US2]: Bilingual FR/AR & RTL (T027–T030)
   │       │
   │       ├──► Phase 5 [US3]: Multi-Hall Calendar (T031–T035)   [can run in parallel with US4/US6/US7]
   │       │
   │       ├──► Phase 6 [US4]: Single-Page Contracts (T036–T044) ──► Phase 7 [US5]: Payments, Cheques & Print (T045–T051)
   │       │
   │       ├──► Phase 8 [US6]: Clients CRM (T052–T057)
   │       │
   │       ├──► Phase 9 [US7]: Halls & Settings (T058–T065)
   │       │
   │       └──► Phase 10 [US8]: Expenses & Executive Dashboard (T066–T072) [aggregates US4 + US5 + US8 data]
   │
   ▼
Phase 11 (Polish, Static Audit & End-to-End Quickstart Validation: T073–T076)
```

### Parallel Execution Examples
- **Foundational (Phase 2):** After `T006–T010` migrations are written, `T011` (`database.ts`), `T012` (`firebase.ts`), `T013` (`supabase.ts`), `T014` (`currency.ts`), `T015` (`pricing.ts`), `T016` (`slots.ts`), `T017` (`i18n`), `T018` (`ui/`), and `T019` (`Modal`/`Drawer`) can all run in parallel.
- **Within US4 (Phase 6):** `T036`, `T037`, `T038` (all 3 `/stitch-analyze-screen` runs), `T039` (`bookings.json` FR/AR), and `T040` (Zod schemas & hooks) can execute in parallel before assembling `T041–T043`.
- **Across Stories (after Phase 3 & 4):** `[US3]` Calendar, `[US6]` Clients CRM, and `[US7]` Halls & Settings touch completely independent feature directories and can be implemented in parallel.

### Suggested Incremental Delivery / MVP Scope
1. **MVP Core (Phases 1–4 + 5–7):** Secure Firebase+Supabase JWT Auth (`US1`), Bilingual FR/AR (`US2`), Multi-Hall Calendar (`US3`), Single-Page Contracts & Pricing (`US4`), and Cashbook/Cheques/Safe Printing (`US5`) — complete end-to-end daily reception workflow.
2. **Full Operations Release (Phases 8–11):** Clients CRM (`US6`), Self-Service Halls/Seasons/Holidays/Staff Admin (`US7`), Expenses & Live Executive Dashboard (`US8`), plus `⌘K` search and full `quickstart.md` verification.
