# Phase 0 Research & Architectural Decisions

**Feature:** `specs/001-venue-management-platform`
**Date:** 2026-12-24

---

## 1. Firebase Auth (Email/Password) + Supabase Native Third-Party Auth JWT

- **Decision:** Use Supabase's native **Firebase Third-Party Auth** integration paired with `@supabase/supabase-js`'s `accessToken` callback returning the signed-in user's Firebase ID Token (`auth.currentUser?.getIdToken(false)`). Assign `{ role: "authenticated", app_role: "admin" | "reception" | "accountant" }` via Firebase Admin SDK custom claims.
- **Rationale:**
  - Eliminates custom HS256 JWT minting servers and removes any need to share Supabase's JWT signing secret.
  - Supabase natively validates Firebase RS256 signatures against Google's JWKS and enforces `iss` + `aud` matching the configured Firebase Project ID.
  - Because this is an internal staff-only platform (no public self-sign-up), provisioning staff via a local Admin CLI (`scripts/create-staff.ts`) works on Firebase's **100% free Spark plan** (no Cloud Functions Blaze upgrade required), while still remaining compatible with Blaze Gen 2 Blocking Functions if desired later.
  - Calling `REVOKE ALL ON SCHEMA public FROM anon` + `ALTER DEFAULT PRIVILEGES ... REVOKE ALL ... FROM anon` guarantees fail-closed zero-anonymous access even if a client sends the publishable key without a valid Firebase JWT.
- **Alternatives Considered:**
  - *Custom Express backend minting Supabase HS256 JWTs:* Adds unnecessary backend hosting/maintenance overhead and secret-rotation risk.
  - *Supabase built-in Auth:* User explicitly requested Firebase Email/Password authentication with JWT forwarding to Supabase.
  - *Using `auth.uid()` in RLS:* Rejected because Firebase UIDs are `text`, not UUIDs; `auth.uid()` throws `invalid input syntax for type uuid`. Must use `(select auth.jwt()->>'sub')`.

---

## 2. Atomic Multi-Slot Overlap Prevention in PostgreSQL

- **Decision:** Enforce booking slot conflict detection inside a PostgreSQL `BEFORE INSERT OR UPDATE` trigger on `bookings` (blocking overlaps on `(hall_id, event_date)` where `status <> 'CANCELLED'`) with error code `P0001` (`BOOKING_SLOT_CONFLICT`), mirrored by a pure frontend `hasSlotOverlap()` helper for immediate UX feedback.
- **Rationale:**
  - Two receptionists booking the same hall simultaneously cannot bypass a database trigger, whereas client-side checks suffer from race conditions.
  - Properly handles asymmetric conflicts: `FULL_DAY` blocks `DAY`, `NIGHT`, and `FULL_DAY`; `DAY` blocks `DAY` and `FULL_DAY`; `NIGHT` blocks `NIGHT` and `FULL_DAY`.
  - Standard `UNIQUE (hall_id, event_date, time_slot)` is insufficient because it would allow `FULL_DAY` and `NIGHT` to coexist on the same date!
- **Alternatives Considered:**
  - *Unique index on `(hall_id, event_date, time_slot)`:* Rejected — fails to prevent `FULL_DAY` overlapping `DAY` or `NIGHT`.
  - *PostgreSQL `EXCLUDE USING gist` with int4range slot mapping:* Viable, requires `btree_gist` extension; a concise trigger with `pg_advisory_xact_lock(hashtext(NEW.hall_id::text || ':' || NEW.event_date::text))` is zero-extension, crystal clear, and serializes concurrent inserts per hall+date safely.

---

## 3. Financial Precision (Integer Millimes) & Derived Payment Balances

- **Decision:** Store all TND amounts as PostgreSQL `integer` millimes (`*_millimes`, where `1 TND = 1000 millimes`, supporting up to ~2.14M TND per single record — or `bigint` if cumulative analytics exceed 2M TND; use `integer` on line columns and `bigint` in aggregate views). Compute `total_paid_millimes` and `balance_due_millimes` dynamically via a `bookings_with_balance` SQL view (`security_invoker = true`) summing `PAYMENT` minus `REFUND` while excluding `BOUNCED` cheques.
- **Rationale:**
  - Tunisian Dinars use 3 decimal places (`5 000,000 TND`). Integer arithmetic avoids IEEE-754 float drift (`0.1 + 0.2 !== 0.3`).
  - Eliminates permanent balance drift found in v1 where `booking.totalPaid` was manually incremented in two React handlers and never reconciled when payments/cheques changed.
  - `security_invoker = true` ensures the view strictly executes under the caller's RLS policies (never bypassing RLS like a default definer view).
- **Alternatives Considered:**
  - *PostgreSQL `numeric(12,3)`:* Valid, but JS receives strings or floats via JSON; integer millimes stays exact across SQL, JSON, TypeScript, and unit tests.
  - *Trigger-maintained `total_paid` column on `bookings`:* Duplicates state unnecessarily when a clean indexed SQL view handles typical venue volumes (< 50k rows) instantaneously.

---

## 4. Bilingual FR (LTR) / AR (RTL) & BiDi Strategy

- **Decision:** Use `i18next` + `react-i18next` with modular JSON namespaces (`fr` and `ar`), synchronized to `<html lang dir>`, paired with **Tailwind CSS v4 logical properties exclusively** (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`, `text-end`, `border-s`, `border-e`, `rounded-s-*`, `rounded-e-*`) and `IBM Plex Sans` + `IBM Plex Sans Arabic` + `IBM Plex Mono`.
- **Rationale:**
  - `IBM Plex Sans` and `IBM Plex Sans Arabic` share identical optical weight and cap-height, preventing layout jumps when toggling languages.
  - Storing uppercase English enum codes in PostgreSQL (`CONFIRMED`, `CASH`, `FULL_DAY`) cleanly separates data from display language; optional `*_ar` columns on configurable entities (`venue_settings`, `halls`, `amenities`, `seasons`, `holidays`) gracefully fall back to the primary French text if blank.
  - Wrapping `+216` phones, `CTR-`/`REC-` refs, MF, and TND figures in `<span dir="ltr" className="inline-block tabular-nums whitespace-nowrap">` with `ar-TN-u-nu-latn` preserves Tunisian Western numerals (`0–9`) and eliminates RTL punctuation scrambling.
- **Alternatives Considered:**
  - *Separate RTL CSS stylesheet:* Hard to maintain and prone to drift; Tailwind v4 logical utilities give automatic zero-duplication RTL mirroring.

---

## 5. Single-Page Overlay Pattern & Safe Print Rendering

- **Decision:** Keep list pages (`/bookings`, `/clients`, `/payments`, `/expenses`, `/halls`) as persistent parent workspaces and render create/edit/inspect workflows inside shared `Modal` (Centered Desktop -> Bottom Sheet Mobile) and `Drawer` (End Slide-Over Desktop -> Bottom Sheet Mobile) primitives synced with URL query params (`?action=new`, `?contract=CTR-...`). Render printable A4 Contracts and Cash Receipts as escaped React components styled with `@media print` (and optional `react-to-print`).
- **Rationale:**
  - Preserves receptionists' search filters, sort order, and scroll position during rapid multi-contract workflows.
  - Eliminates the critical Stored XSS vulnerability caused by v1's `window.open().document.write(...)` template-string interpolation.
  - Supports instant switching between `Français`, `العربية`, and `Bilingue FR/AR` print previews using the exact same React templates.
- **Alternatives Considered:**
  - *Separate `/bookings/new` and `/bookings/:id` pages:* Rejected by user in favor of staying on one single Bookings workspace.
  - *Server-side PDF generation (Puppeteer/Edge Function):* Unnecessary operational complexity for v1 when native browser print (`@page { size: A4; margin: 12mm; }`) produces crisp vector PDFs and direct thermal/laser printing instantly offline/online.

---

## 6. Design System & Icon Asset Governance

- **Decision:** Enforce [`dar_el_f_te_design_system.md`](../../dar_el_f_te_design_system.md) + [`design-system/manage-salle/MASTER.md`](../../design-system/manage-salle/MASTER.md) tokens in `src/index.css` (`@theme`), use `@phosphor-icons/react` strictly matching `stitch_screens/extracted_icons/icons_manifest.json` (plus `custom_svgs/` copied to `src/assets/icons/`), and require `/stitch-analyze-screen` before coding and `/verify-implementation` after coding every screen.
- **Rationale:** Guarantees pixel-accurate visual parity with the 19 approved Google Stitch screens, zero hand-drawn SVG drift, and zero regressions back to v1's generic styling.
