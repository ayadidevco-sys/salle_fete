# AGENTS.md — Manage Salle v2 (`F:\manage_salle_project`)

> Authoritative engineering, security, database, bilingual (FR/AR RTL), and UI/UX guidelines for all developers and AI coding agents working in `F:\manage_salle_project`.

---

## 1. Project Identity & Scope

- **Product:** *Manage Salle v2 ("Dar El Fête")* — Reception & Wedding Hall Management System tailored for Tunisian celebration venues.
- **Core Capabilities:** Multi-hall resource scheduling (`DAY` / `NIGHT` / `FULL_DAY`), automated seasonal/weekend/holiday pricing in TND, Client CRM (with CIN), Contracts & Add-on Extras, Cashbook & Post-Dated Cheque Tracking, Refunds, Expenses, Role-Based Access Control, and printable A4 Contracts & Cash Receipts in **French (`fr`)**, **Arabic (`ar`)**, or **Bilingual**.
- **Reference Docs & Downloaded Design Assets:**
  - Step-by-step build roadmap: [`PROJECT_PLAN.md`](PROJECT_PLAN.md)
  - Stitch Design System (YAML tokens + specs): [`dar_el_f_te_design_system.md`](dar_el_f_te_design_system.md)
  - `ui-ux-pro-max` Master Design System: [`design-system/manage-salle/MASTER.md`](design-system/manage-salle/MASTER.md)
  - Downloaded Google Stitch screens (`code.html` + `screen.png` per screen): `stitch_screens/stitch_screens/`
  - **Extracted SVG Icons Library (MANDATORY SOURCE):** `stitch_screens/extracted_icons/` (`phosphor/regular/`, `phosphor/fill/`, `phosphor/bold/`, `custom_svgs/`, and [`icons_manifest.json`](stitch_screens/extracted_icons/icons_manifest.json))
  - **Project-Local Verification & Analysis Skills (MANDATORY WORKFLOW):**
    - [`/stitch-analyze-screen`](.agents/skills/stitch-analyze-screen/SKILL.md) — Dissect full Stitch DOM hierarchy, tokens, icons, and FR/AR strings **before** coding any screen
    - [`/verify-implementation`](.agents/skills/verify-implementation/SKILL.md) — Verify DOM-to-JSX structure, tokens, extracted icons, RTL, and security **after** coding any screen

### Downloaded Stitch Screen-to-Feature Map (`stitch_screens/stitch_screens/`)

Before implementing any page, modal, or drawer, inspect **both** `code.html` and `screen.png` in its corresponding folder below:

| Route / UI Surface | Pattern (Desktop -> Mobile) | Stitch Reference Folder (`stitch_screens/stitch_screens/...`) |
|---|---|---|
| `/login` | Full Page | `connexion_dar_el_f_te/` *(includes `images/` login showcase photo -> copy to `public/images/`)* |
| `/dashboard` (FR LTR) | Full Page | `tableau_de_bord_complexe_palais_des_f_tes/` |
| `/dashboard` (AR RTL ref) | Full Page (`dir="rtl"`) | `code.html` & `screen.png` *(root of `stitch_screens/stitch_screens/`)* |
| `/calendar` | Full Page | `planning_des_salles_complexe_palais_des_f_tes/` |
| `/bookings` (Table) | Full Page | `r_servations_contrats_complexe_palais_des_f_tes/` |
| `/bookings` Create / Edit | Wide Centered Modal -> Bottom Sheet | `nouveau_contrat_complexe_palais_des_f_tes/` *(strip duplicate top bar)* |
| `/bookings` Detail & A4 Print | End Slide-Over Drawer -> Bottom Sheet | `d_tail_contrat_ctr_2026_014_complexe_palais_des_f_tes/` *(strip duplicate top bar)* |
| `/clients` | Full Page | `clients_contacts_complexe_palais_des_f_tes/` |
| `/clients` Add / Edit | Centered Modal -> Bottom Sheet | `nouveau_client_modale_complexe_palais_des_f_tes/` |
| `/payments` | Full Page | `comptabilit_caisse_ch_ques_complexe_palais_des_f_tes/` |
| `/payments` Pay / Refund + Receipt | Centered Modals -> Bottom Sheet | `modales_versement_re_u_officiel_complexe_palais_des_f_tes/` |
| `/expenses` | Full Page | `d_penses_charges_complexe_palais_des_f_tes/` |
| `/expenses` Add / Edit | Centered Modal -> Bottom Sheet | `ajouter_une_d_pense_modale_complexe_palais_des_f_tes/` |
| `/halls` | Full Page | `salles_grille_tarifaire_complexe_palais_des_f_tes/` |
| `/halls` Add / Edit | End Slide-Over Drawer -> Bottom Sheet | `diteur_de_salle_complexe_palais_des_f_tes/` |
| `/settings` (Tab 1 Venue) | Full Page | `param_tres_administration_complexe_palais_des_f_tes/` |
| `/settings` (Tabs 2–3 Seasons/Holidays) | Tab Panel on `/settings` | `haute_saison_jours_f_ri_s_tn_complexe_palais_des_f_tes/` |
| `/settings` (Tab 4 Staff/Roles) | Tab Panel on `/settings` | `quipe_r_les_complexe_palais_des_f_tes/` |
| Icon Library Reference | Reference Sheet | `iconographie_biblioth_que_d_ic_nes_dar_el_f_te/` + extracted SVGs in `stitch_screens/extracted_icons/` |

---

## 2. Tech Stack

- **Frontend:** React 19, TypeScript (`strict: true`, `noUncheckedIndexedAccess: true`), Vite, Tailwind CSS v4 (`@tailwindcss/vite`), React Router v7, TanStack Query v5, React Hook Form + Zod.
- **Internationalization:** `i18next` + `react-i18next` supporting **French (`fr`, LTR)** and **Arabic (`ar`, RTL)**.
- **Icons & Charts:** `@phosphor-icons/react` (primary icon family; zero emojis in UI/prints) and `recharts`.
- **Authentication:** **Firebase Authentication (Email/Password ONLY)** via official Firebase Web SDK.
- **Database:** **Supabase PostgreSQL** connected via native **Firebase Third-Party Auth (JWT)** with strict Row Level Security (RLS) and **ZERO anonymous calls**.
- **Testing:** Vitest + React Testing Library.

---

## 3. Non-Negotiable Security & Auth Invariants (Firebase + Supabase JWT)

1. **Zero Anonymous Database Access:**
   - The `anon` Postgres role MUST have zero grants on `public` schema, tables, sequences, and functions (`REVOKE ALL ... FROM anon`).
   - Every table MUST have `ALTER TABLE ... ENABLE ROW LEVEL SECURITY;` and policies scoped strictly `TO authenticated`. Never create policies `TO anon` or `TO public`.
   - Never fire any Supabase query before Firebase Auth confirms a signed-in user with `claims.role === 'authenticated'`.
2. **Supabase Client Initialization Rule:**
   - Always pass the Firebase ID token via the official `accessToken` callback:
     ```ts
     createClient(url, publishableKey, {
       accessToken: async () => (await auth.currentUser?.getIdToken(false)) ?? null,
     });
     ```
   - Never call `supabase.auth.*` methods on this client — all sign-in, sign-out, password reset, and session state belong to Firebase Auth.
3. **Firebase UID Type Rule (CRITICAL):**
   - Firebase UIDs are `text` strings, **NOT UUIDs**.
   - Never call `auth.uid()` in Supabase SQL or RLS policies (it casts to `uuid` and crashes).
   - Always use `(select auth.jwt()->>'sub')` (via `public.current_firebase_uid()`).
   - All user reference columns (`firebase_uid`, `created_by`, `updated_by`, `recorded_by`, `actor_uid`) MUST be `text`.
4. **Custom Claims & RBAC:**
   - Every Firebase staff user MUST have `{ role: "authenticated", app_role: "admin" | "reception" | "accountant" }`.
   - Enforce RBAC in **PostgreSQL RLS first** — UI hiding is convenience only, never security.
   - Never commit Firebase service account JSON files, private keys, or `SUPABASE_SECRET_KEY` / `service_role` keys to the repository or expose them in `VITE_*` variables.
5. **Zero XSS in Printing & Private Storage:**
   - **NEVER** use `window.open().document.write(...)` with interpolated HTML strings for receipts or contracts.
   - Render all printable A4 Contracts and Cash Receipts as escaped React components using `@media print` / `react-to-print`.
   - Any uploaded files (such as expense invoices in `expense-receipts`) MUST live in a **private** Supabase Storage bucket (`public = false`) governed by `TO authenticated` RLS policies — never a public bucket.

---

## 4. Database & Domain Integrity Invariants

1. **Integer Millimes Currency ONLY:**
   - All monetary columns use suffix `*_millimes` and Postgres `integer` (`1 TND = 1000 millimes`, e.g., `5 000,000 TND` = `5000000`).
   - Never store floats/decimals for currency in DB or perform arithmetic on formatted TND strings.
2. **Language-Neutral Database Enums:**
   - Store status, time slot, event type, payment method, and cheque status as uppercase English enum codes (`CONFIRMED`, `PENDING`, `CANCELLED`, `DAY`, `NIGHT`, `FULL_DAY`, `CASH`, `CHECK`, `TRANSFER`, `CARD`, `CLEARED`, `BOUNCED`).
   - Translate enum codes exclusively in the i18n presentation layer.
3. **Single Source of Truth for Balances:**
   - Never store a mutable `total_paid` column on `bookings`.
   - Always derive `total_paid_millimes` and `balance_due_millimes` from `payments` (`PAYMENT - REFUND`, excluding `BOUNCED` cheques) via the `bookings_with_balance` SQL view (`security_invoker = true`).
4. **Atomic Slot-Overlap Protection:**
   - Double-booking prevention MUST be enforced by a PostgreSQL trigger on `bookings`:
     - `FULL_DAY` conflicts with `DAY`, `NIGHT`, and `FULL_DAY`.
     - `DAY` conflicts with `DAY` and `FULL_DAY`.
     - `NIGHT` conflicts with `NIGHT` and `FULL_DAY`.
   - Frontend conflict checks are UX helpers only; always handle Postgres conflict errors gracefully.
5. **No Cascading History Loss:**
   - `bookings.hall_id`, `bookings.client_id`, and `payments.booking_id` MUST use `ON DELETE RESTRICT`.
   - Archive/deactivate halls (`is_active = false`) instead of hard-deleting halls with booking history.
6. **Sequential Business References:**
   - Never generate contract/receipt IDs with `Date.now()`. Use PostgreSQL sequences (`CTR-YYYY-XXXX`, `REC-YYYY-XXXX`).
7. **No Hardcoded Dates or Fake KPIs:**
   - Never hardcode "today" dates (e.g., `'2026-07-21'`) or static KPI strings. Always compute live from real database records and `new Date()`.

---

## 5. Bilingual (FR / AR) & RTL Engineering Rules

1. **Zero Hardcoded UI Strings:**
   - Every visible label, button, validation error, toast, modal title, table header, and print label MUST come from `src/i18n/locales/fr/*.json` and `src/i18n/locales/ar/*.json` with matching keys.
2. **Document Direction Sync:**
   - Switching language MUST update `document.documentElement.lang` (`fr` | `ar`) and `document.documentElement.dir` (`ltr` | `rtl`) immediately.
3. **Tailwind Logical Properties ONLY:**
   - **DO:** `ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`, `text-end`, `border-s`, `border-e`, `rounded-s-*`, `rounded-e-*`.
   - **DON'T:** `ml-*`, `mr-*`, `pl-*`, `pr-*`, `left-*`, `right-*`, `text-left`, `text-right`, `border-l`, `border-r`.
4. **Directional Icon Mirroring:**
   - Add `rtl:scale-x-[-1]` to directional Phosphor icons (`CaretLeft`, `CaretRight`, `ArrowLeft`, `ArrowRight`, `SignOut`).
5. **BiDi Isolation for Numbers & Identifiers:**
   - Render phone numbers (`+216 ...`), contract/receipt codes (`CTR-...`, `REC-...`), matricule fiscal, and TND amounts inside `<span dir="ltr" className="inline-block tabular-nums whitespace-nowrap">`.
   - Use Western digits (`0–9`) in both French (`fr-TN`) and Arabic (`ar-TN-u-nu-latn`), matching Tunisian business conventions (`TND` in FR, `د.ت` in AR).

---

## 6. UI/UX & Design System Rules (`ui-ux-pro-max`)

Before creating or modifying any UI screen or component:
1. **MANDATORY — Run `/stitch-analyze-screen` FIRST:**
   - Before writing any JSX/TSX for a screen, modal, or drawer, ALWAYS invoke `/stitch-analyze-screen` against its matching folder in `stitch_screens/stitch_screens/` (see the Screen-to-Feature Map in Section 1) to extract the **full DOM hierarchy**, parent-child nesting, tokens from [`dar_el_f_te_design_system.md`](dar_el_f_te_design_system.md) & [`MASTER.md`](design-system/manage-salle/MASTER.md), extracted Phosphor icons from `stitch_screens/extracted_icons/icons_manifest.json`, RTL logical-class conversions, and bilingual `fr`/`ar` `i18next` keys.
   - Never guess or approximate a Stitch screen's DOM layout from memory.
   - Do **NOT** copy-paste raw Stitch HTML directly: convert into modular React 19 + Tailwind v4 components, replace all static text with `i18next` keys (`fr` + `ar`), replace any directional classes with Tailwind logical properties (`ms-*`/`me-*`/`ps-*`/`pe-*`/`start-*`/`end-*`/`text-start`/`text-end`), and use extracted icons (`stitch_screens/extracted_icons/` / `@phosphor-icons/react`).
   - Keep `stitch_screens/` as a read-only design reference folder (never import files directly from `stitch_screens/` into `src/`; copy needed static images like the login venue photo into `public/images/` and copy needed extracted SVGs from `stitch_screens/extracted_icons/` into `src/assets/icons/` or import the exact matching Phosphor icon from `@phosphor-icons/react`).
   - **After implementing** each screen, modal, or drawer, ALWAYS run `/verify-implementation` against its Stitch `code.html` and fix every Priority 1 (Structure), Priority 2 (Tokens/Icons), and Priority 3 (RTL/Security/A11y) finding before marking the screen done.
2. **Enforce Token Consistency:**
   - Canvas `#FAFAF9`, Surface `#FFFFFF`, Muted `#F5F5F4`, Border `#D6D3D1`, Sidebar `#1C1917`, Primary CTA `#A16207` (hover `#854D0E`), Ink `#0C0A09`, Secondary `#44403C`, Muted `#57534E`.
   - Use each hall's `color_hex` consistently across Calendar, Charts, Badges, and Hall cards.
3. **Typography & Layout Discipline:**
   - `IBM Plex Sans` (FR) + `IBM Plex Sans Arabic` (AR) + `IBM Plex Mono` (financial/codes) + `Cormorant Garamond`/`Amiri` (editorial/print headers).
   - Base body/table text >= `14px` (`text-sm`). Never wrap currency values or status pills (`whitespace-nowrap`).
   - Keep top headers compact (`60px`) — no giant repeated hero banners on internal pages.
   - Always give `<select>` elements `pe-9` so text never overlaps dropdown chevrons.
4. **Single-Page Overlay & Responsive Bottom Sheet Architecture:**
   - Never navigate away from operational list pages for create/edit/inspect flows — keep filters, search, and scroll state intact behind a dimmed backdrop (`rgba(12, 10, 9, 0.45)`) with optional URL query sync (`?action=new`, `?contract=CTR-...`).
   - **Wide Centered Modal (Desktop) -> Bottom Sheet (Mobile):** Create/Edit Contract (`/bookings`), Add/Edit Client (`/clients`), Record Payment/Refund & Official Cash Receipt (`/payments`), Add/Edit Expense (`/expenses`).
   - **End-Side Slide-Over Drawer (Right in LTR / Left in RTL) -> Bottom Sheet (Mobile):** Contract Detail & A4 Preview (`/bookings`), Add/Edit Hall with full 4×3 TND rate matrix (`/halls`).
5. **Icons (STRICT — NEVER GENERATE OR HAND-DRAW ICONS) & Accessibility:**
   - **ALL extracted project icons already exist in `stitch_screens/extracted_icons/`** (`phosphor/regular/` [86 SVGs], `phosphor/fill/` [15 SVGs], `phosphor/bold/` [1 SVG], `custom_svgs/` [5 SVGs], indexed in [`stitch_screens/extracted_icons/icons_manifest.json`](stitch_screens/extracted_icons/icons_manifest.json)).
   - **NEVER generate, hand-write, or invent inline `<svg>` icon paths yourself.** Always source icons strictly from `stitch_screens/extracted_icons/` (copied into `src/assets/icons/`) or the exact matching component from `@phosphor-icons/react` listed in `icons_manifest.json -> phosphor_react_imports` (`weight="regular"` default; `weight="fill"` active nav/status only).
   - Never use emojis as UI or receipt icons. If a new Stitch screen adds icons later, re-run `node stitch_screens/extract_stitch_icons.mjs` to update `extracted_icons/`.
   - Decorative icons get `aria-hidden="true"`; icon-only buttons get translated `aria-label`.
   - All interactive controls keep visible `focus-visible:ring-2 focus-visible:ring-[#A16207] focus-visible:ring-offset-2`.
   - Respect `motion-reduce:transition-none motion-reduce:animate-none`.
   - Never use `window.alert()` or `window.confirm()` — always use accessible in-app modals and toasts with focus trap + `Escape` close.

---

## 7. Code Organization & Verification Commands

- **Component Size Limit:** Keep components modular (< 300 lines). Split complex screens (e.g., Bookings) into focused subcomponents (`BookingFilters`, `BookingsTable`, `BookingForm`, `BookingExtrasEditor`, `BookingDetailDrawer`).
- **Validation:** Validate every form and API payload with Zod schemas shared by feature module.
- **Required Checks Before Marking Any Task Done:**
  1. `npx tsc --noEmit` -> 0 errors under `strict: true`.
  2. `npm run test` -> all Vitest unit tests (pricing engine, millimes formatting, conflict logic) pass.
  3. `npm run build` -> clean production bundle with zero warnings/errors.
  4. Verify both **French (`LTR`)** and **Arabic (`RTL`)** views in the browser (desktop + mobile) with zero horizontal overflow, zero console errors, and zero unauthenticated Supabase calls.
