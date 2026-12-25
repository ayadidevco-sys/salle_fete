# Implementation Plan: Bilingual Celebration Hall Management Platform ("Dar El Fête")

**Feature Directory:** `specs/001-venue-management-platform`
**Spec:** [`spec.md`](spec.md)
**Created:** 2026-12-24
**Status:** Phase 1 Design Complete — Ready for `/speckit-tasks`

---

## 1. Summary

Build **Manage Salle v2 ("Dar El Fête")** from scratch inside `F:\manage_salle_project` as a bilingual (**French LTR / Arabic RTL**) single-page web application for Tunisian celebration halls. Staff authenticate exclusively via **Firebase Authentication (Email/Password)** with custom JWT claims (`role: "authenticated"`, `app_role: "admin" | "reception" | "accountant"`), and every database and file operation hits **Supabase PostgreSQL & Private Storage** through native Firebase Third-Party Auth with **zero anonymous privileges**, integer **millimes** accounting, atomic double-booking slot protection, safe React printing for A4 Contracts and Cash Receipts, and UI fidelity verified against all **19 downloaded Google Stitch screens** and **102 extracted Phosphor SVG icons**.

---

## 2. Technical Context

| Dimension | Decision |
|---|---|
| **Frontend Runtime & Language** | React 19, TypeScript 5.8+ (`strict: true`, `noUncheckedIndexedAccess: true`), Vite 6+ |
| **Styling & Design System** | Tailwind CSS v4 (`@tailwindcss/vite`) configured with exact tokens from `dar_el_f_te_design_system.md` and `design-system/manage-salle/MASTER.md`; logical CSS utilities ONLY (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`, `text-end`) |
| **Routing & Overlays** | React Router v7 for primary pages (`/login`, `/dashboard`, `/calendar`, `/bookings`, `/clients`, `/payments`, `/expenses`, `/halls`, `/settings`) + URL query params (`?action=new`, `?contract=CTR-...`) driving in-page Centered Modals & End Slide-Over Drawers (Desktop) -> Bottom Sheets (Mobile) |
| **Server State & Forms** | TanStack Query v5 (gated on confirmed Firebase Auth session) + React Hook Form + Zod v3/v4 schemas |
| **Internationalization** | `i18next` + `react-i18next` with modular `fr` & `ar` JSON namespaces, runtime `<html lang dir>` sync, Western digits (`fr-TN` / `ar-TN-u-nu-latn`), BiDi `<span dir="ltr">` isolation |
| **Icons & Charts** | `@phosphor-icons/react` strictly matching `stitch_screens/extracted_icons/icons_manifest.json` (plus `custom_svgs/` copied to `src/assets/icons/`); `recharts` for Dashboard analytics |
| **Authentication** | Firebase Auth Web SDK (Email/Password ONLY; public sign-up disabled); staff provisioned via `scripts/create-staff.ts` (Firebase Admin SDK setting `{ role: 'authenticated', app_role }`, works on free Spark plan) |
| **Database & Storage** | Supabase PostgreSQL with native Firebase Third-Party Auth (`accessToken` callback on `createClient`), `REVOKE ALL FROM anon`, strict `TO authenticated` RLS using `(select auth.jwt()->>'sub')` (`text`), and private `expense-receipts` Storage bucket |
| **Printing** | Safe React `@media print` components (`src/components/print/`) for A4 Rental Contracts and Cash Receipts (`FR` / `AR` / `Bilingual`) — zero `document.write()` |
| **Testing & Quality Gates** | Vitest + React Testing Library (pricing engine, millimes formatting, conflict rules, key UI flows), `tsc --noEmit`, plus mandatory `/stitch-analyze-screen` (before) and `/verify-implementation` (after) per screen |

All technical unknowns were resolved in [`research.md`](research.md) — zero `NEEDS CLARIFICATION` items remain.

---

## 3. Constitution Check (Pre-Design & Post-Design Gate Evaluation)

Evaluated against every invariant in [`AGENTS.md`](../../AGENTS.md):

| Gate | Requirement | Status | Verification Mechanism |
|---|---|---|---|
| **G1 — Zero-Anon Security** | `REVOKE ALL FROM anon`; `ENABLE ROW LEVEL SECURITY` on every table; `TO authenticated` only; private Storage bucket | ✅ PASS | Migration `001_lockdown_anon.sql` + `004_views_and_rls.sql` + unauthenticated REST smoke test |
| **G2 — Firebase UID as `text`** | Never call `auth.uid()`; always `(select auth.jwt()->>'sub')`; user columns are `text` | ✅ PASS | Enforced in `data-model.md` and `contracts/supabase-rls-and-rpc.md` |
| **G3 — Integer Millimes** | All monetary fields `*_millimes integer`; zero floating-point currency math | ✅ PASS | Enforced across all DB tables, Zod schemas, `src/utils/currency.ts`, and Vitest unit tests |
| **G4 — Atomic Overlap Guard** | DB trigger blocks `FULL_DAY` vs `DAY`/`NIGHT`/`FULL_DAY` overlaps on `(hall_id, event_date)` | ✅ PASS | Migration `003_overlap_and_sequences.sql` (`BOOKING_SLOT_CONFLICT`) |
| **G5 — Derived Balances** | No mutable `total_paid` on `bookings`; computed via `bookings_with_balance` (`security_invoker = true`) | ✅ PASS | View subtracts `REFUND` and ignores `BOUNCED` cheques |
| **G6 — No History Loss** | `ON DELETE RESTRICT` on `bookings.hall_id`, `bookings.client_id`, `payments.booking_id`; hall archiving (`is_active = false`) | ✅ PASS | Enforced in `002_schema.sql` |
| **G7 — Zero XSS Printing** | No `window.open().document.write()`; React print views only; no `alert()`/`confirm()` | ✅ PASS | Dedicated `src/components/print/` + `ConfirmDialog` + `/verify-implementation` check |
| **G8 — Bilingual FR/AR RTL** | Zero hardcoded strings; Tailwind logical properties only; BiDi `dir="ltr"` isolation; RTL icon flips | ✅ PASS | Enforced by `i18next` namespaces + `/stitch-analyze-screen` + `/verify-implementation` |
| **G9 — Extracted Icons Only** | Never hand-draw `<svg>`; strictly use `stitch_screens/extracted_icons/` / `@phosphor-icons/react` matching `icons_manifest.json` | ✅ PASS | Checked on every screen via `/verify-implementation` |
| **G10 — Stitch Analysis Gate** | Run `/stitch-analyze-screen` before coding each screen and `/verify-implementation` after | ✅ PASS | Built directly into task breakdown for every UI screen |

**Gate Verdict:** All 10 gates **PASS** with zero unjustified violations.

---

## 4. Target Source Architecture

```text
F:\manage_salle_project\
├── public/
│   └── images/                              # Copied brand assets (login venue photo from Stitch)
├── scripts/
│   └── create-staff.ts                      # Local Firebase Admin + Supabase staff_profiles CLI
├── supabase/
│   └── migrations/
│       ├── 001_lockdown_anon.sql            # REVOKE ALL FROM anon + GRANT USAGE TO authenticated
│       ├── 002_schema.sql                   # All 14 normalized tables, enums, FKs, indexes
│       ├── 003_overlap_and_sequences.sql    # Slot conflict trigger, CTR-/REC- sequences, audit triggers
│       ├── 004_views_and_rls.sql            # current_firebase_uid(), current_app_role(), bookings_with_balance, RLS, private storage RLS
│       └── 005_seed_defaults.sql            # Default venue_settings, Tunisian national holidays, standard amenities
└── src/
    ├── main.tsx
    ├── index.css                            # Tailwind v4 @theme tokens from dar_el_f_te_design_system.md + @media print
    ├── app/
    │   ├── App.tsx                          # QueryClientProvider + I18nextProvider + ToastProvider + Router
    │   ├── Router.tsx                       # Protected routes + role guards
    │   ├── AuthGate.tsx                     # Firebase onIdTokenChanged + role='authenticated' verification
    │   └── AppShell.tsx                     # Obsidian Stone sidebar + 60px top bar + Cmd+K global search + FR|AR toggle
    ├── assets/
    │   └── icons/                           # Copied custom_svgs/ from stitch_screens/extracted_icons/
    ├── i18n/
    │   ├── index.ts                         # i18next config + document.documentElement lang/dir sync
    │   └── locales/
    │       ├── fr/                          # common, auth, dashboard, calendar, bookings, clients, payments, expenses, halls, settings, print
    │       └── ar/                          # 1:1 matching Arabic namespaces
    ├── lib/
    │   ├── firebase.ts                      # Firebase Auth Web SDK
    │   ├── supabase.ts                      # createClient with Firebase JWT accessToken() callback
    │   └── queryKeys.ts                     # Centralized TanStack Query key factory
    ├── types/
    │   └── database.ts                      # Strict TypeScript domain models matching 002_schema.sql
    ├── utils/
    │   ├── currency.ts                      # tndToMillimes, millimesToTnd, formatMillimes (TND / د.ت)
    │   ├── currency.test.ts
    │   ├── pricing.ts                       # Pure calculateHallPrice() (Holiday > High Season > Weekend > Normal)
    │   ├── pricing.test.ts
    │   ├── slots.ts                         # Pure hasSlotOverlap() helper mirroring DB trigger
    │   ├── slots.test.ts
    │   └── csv.ts                           # Safe RFC-4180 CSV exporter (formula-injection hardened)
    ├── components/
    │   ├── ui/                              # Button, Badge, Modal (Desktop centered -> Mobile bottom sheet),
    │   │                                    # Drawer (End slide-over -> Mobile bottom sheet), ConfirmDialog,
    │   │                                    # Toast, Select (pe-9), Input, BiDiText, EmptyState, Skeleton
    │   └── print/
    │       ├── PrintableContractA4.tsx      # Safe React A4 Contrat de Location (FR / AR / Bilingual)
    │       └── PrintableCashReceipt.tsx     # Safe React Official Cash Receipt (FR / AR / Bilingual)
    └── features/
        ├── auth/                            # LoginPage, AuthContext, useAuth
        ├── dashboard/                       # DashboardPage, KpiRow, RevenueExpenseChart, HallDonutChart, UpcomingTable, AlertsCard
        ├── calendar/                        # CalendarPage, MonthGrid, HallTimelineView, DayAvailabilityPanel
        ├── bookings/                        # BookingsPage, BookingFilters, BookingsTable, BookingFormModal,
        │                                    # BookingExtrasEditor, BookingDetailDrawer
        ├── clients/                         # ClientsPage, ClientsTable, ClientProfilePanel, ClientFormModal
        ├── payments/                        # PaymentsPage, PaymentKpiRow, PaymentsLedgerTable, ChequesTrackerTable,
        │                                    # PaymentFormModal, ReceiptPreviewModal
        ├── expenses/                        # ExpensesPage, ExpenseKpiRow, ExpensesTable, ExpenseFormModal
        ├── halls/                           # HallsPage, HallCard, HallEditorDrawer
        └── settings/                        # SettingsPage, VenueIdentityTab, SeasonsHolidaysTab, StaffRolesTab
```

---

## 5. Phased Implementation Roadmap

1. **Stage A — Project Foundation & Tooling:** Scaffold Vite + React 19 + TypeScript strict + Tailwind v4 theme tokens (`dar_el_f_te_design_system.md`), `i18next` FR/AR engine, Firebase + Supabase JWT clients, and reusable RTL-safe UI primitives (`Modal`, `Drawer`, `BottomSheet`, `ConfirmDialog`, `Toast`, `BiDiText`).
2. **Stage B — Database Migrations & Staff Provisioning:** Apply SQL migrations `001`–`005` on Supabase, configure Firebase Third-Party Auth, run `scripts/create-staff.ts` for initial Owner/Admin + Reception + Accountant test accounts, and verify zero-anon lockdown.
3. **Stage C — Pure Domain Engines + Unit Tests:** Implement & test `currency.ts` (millimes), `pricing.ts` (multi-season, single-month, cross-year, Hijri/Gregorian holidays, explicit `FULL_DAY`), and `slots.ts` (overlap rules).
4. **Stage D — Auth Shell & Core Configuration Screens (Stitch-Analyzed + Verified):**
   - `/login` (`connexion_dar_el_f_te`)
   - `AppShell` (FR LTR + AR RTL verified against `tableau_de_bord` & root Arabic `code.html`)
   - `/settings` (3 tabs: `param_tres_administration`, `haute_saison_jours_f_ri_s_tn`, `quipe_r_les`)
   - `/halls` + Hall Editor Drawer (`salles_grille_tarifaire`, `diteur_de_salle`)
5. **Stage E — Operational Core (Stitch-Analyzed + Verified):**
   - `/clients` + Client Modal (`clients_contacts`, `nouveau_client_modale`)
   - `/calendar` (`planning_des_salles` — Month Grid + Hall Timeline + Day Inspector)
   - `/bookings` + Create/Edit Modal + Detail Drawer + A4 Print (`r_servations_contrats`, `nouveau_contrat`, `d_tail_contrat_ctr_2026_014`)
6. **Stage F — Finance, Expenses & Dashboard (Stitch-Analyzed + Verified):**
   - `/payments` + Payment/Refund Modal + Cash Receipt Print (`comptabilit_caisse_ch_ques`, `modales_versement_re_u_officiel`)
   - `/expenses` + Expense Modal (`d_penses_charges`, `ajouter_une_d_pense_modale`)
   - `/dashboard` (`tableau_de_bord` + root Arabic RTL `code.html`)
7. **Stage G — End-to-End Verification & Hardening:** Execute all validation scenarios in [`quickstart.md`](quickstart.md) across FR (`LTR`), AR (`RTL`), desktop, mobile, print preview, and RBAC roles.

---

## 6. Generated Planning Artifacts

- [`research.md`](research.md) — Architecture & integration decisions with rationale and alternatives
- [`data-model.md`](data-model.md) — Full 14-table normalized schema, views, triggers, state transitions, and RLS matrix
- [`contracts/supabase-rls-and-rpc.md`](contracts/supabase-rls-and-rpc.md) — Data API, RLS, Storage, Error, and Staff CLI contracts
- [`contracts/ui-and-i18n-contracts.md`](contracts/ui-and-i18n-contracts.md) — Route/overlay URL contracts, Stitch screen mapping, i18n namespaces, and Pricing Engine contract
- [`quickstart.md`](quickstart.md) — Runnable setup & end-to-end validation scenarios
