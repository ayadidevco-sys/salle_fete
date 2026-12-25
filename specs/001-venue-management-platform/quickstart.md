# Quickstart & End-to-End Validation Guide

**Feature:** `specs/001-venue-management-platform`
**Workspace:** `F:\manage_salle_project`

---

## 1. Prerequisites

1. **Node.js 22+** and **npm** installed.
2. **Firebase Project** with **Email/Password** sign-in enabled (`localhost` in Authorized Domains; Anonymous & public sign-ups disabled).
3. **Supabase Project** with **Third-Party Auth -> Firebase** configured using your Firebase Project ID.
4. `.env.local` populated from `.env.example` with `VITE_FIREBASE_*`, `VITE_SUPABASE_URL`, and `VITE_SUPABASE_PUBLISHABLE_KEY`.

---

## 2. Database & Staff Bootstrap

1. Apply Supabase migrations in order (`supabase/migrations/001_lockdown_anon.sql` through `005_seed_defaults.sql`).
2. Provision test staff accounts via the local Admin CLI (see `contracts/supabase-rls-and-rpc.md`):
   - One `admin` account
   - One `reception` account
   - One `accountant` account
3. Start the local application and run unit checks:
   ```powershell
   npm install
   npx tsc --noEmit
   npm run test
   npm run dev
   ```

---

## 3. End-to-End Validation Scenarios

### Scenario 1 — Zero-Anon Lockdown Verification (`SC-001`)
1. Send an unauthenticated HTTP request to `<VITE_SUPABASE_URL>/rest/v1/bookings?select=*` passing only `apikey: <VITE_SUPABASE_PUBLISHABLE_KEY>` (no `Authorization: Bearer <firebase_jwt>`).
2. **Expected:** HTTP `401` or `403` (`permission denied`), `0` rows returned.
3. Open `/dashboard` in an incognito browser window -> **Expected:** Immediate redirect to `/login`; Network tab shows `0` Supabase requests fired before sign-in.

### Scenario 2 — Role-Based Access Enforcement (`SC-001`)
1. Sign in as `reception`: create a client and booking -> **Expected:** Succeeds. Attempt to edit Hall rate cards or view Settings -> Team & Roles -> **Expected:** Blocked in UI and rejected (`42501`) if called directly.
2. Sign in as `accountant`: view Dashboard, Bookings, Payments, Expenses, export CSV -> **Expected:** Succeeds; all write mutations disabled and rejected by RLS.

### Scenario 3 — Atomic Slot Overlap Prevention (`SC-002`)
1. Create a `FULL_DAY` booking on Hall A for `2026-08-15`.
2. Attempt to book Hall A on `2026-08-15` for `NIGHT` (and separately for `DAY`).
3. **Expected:** Rejected with translated `BOOKING_SLOT_CONFLICT` notice; 0 conflicting rows created.
4. Cancel the `FULL_DAY` booking -> re-attempt `NIGHT` booking -> **Expected:** Succeeds immediately.

### Scenario 4 — Pricing Engine & Millime Accuracy (`SC-003`)
1. In Settings, add a single-month high-season window (`July 10 – July 25`) and a Hijri holiday (`2026-06-06`).
2. Open New Contract Modal over `/bookings`, pick `2026-06-06` (`Holiday`), `2026-07-15` (`High Season`), `2026-07-28` (`Normal`), and a Friday Daytime (`Weekend • Journée`).
3. **Expected:** Exact 12-cell rate card price applied with dynamic French/Arabic tier labels, exact millime totals across extras and discount.

### Scenario 5 — Post-Dated Cheque & Refund Reconciliation (`SC-003`)
1. Record a `2 000,000 TND` Cash deposit + `3 000,000 TND` Cheque (`PENDING`) on a `5 000,000 TND` contract -> Balance shows `0,000 TND` (with `3 000,000 TND` pending cheque notice).
2. Mark the cheque `BOUNCED` -> **Expected:** Contract balance automatically restores to `3 000,000 TND` and Dashboard Treasury decreases by `3 000,000 TND`.
3. Record a `500,000 TND` Refund -> **Expected:** Total Paid becomes `1 500,000 TND`, Balance becomes `3 500,000 TND`.

### Scenario 6 — Bilingual FR (LTR) & AR (RTL) Parity (`SC-005`)
1. Toggle `FR | العربية` across all 9 pages + all 6 modals/drawers on desktop (`1440px`) and mobile (`390px`).
2. **Expected:** Sidebar flips cleanly to the right in Arabic, drawers slide from left, directional chevrons mirror, zero untranslated strings, zero horizontal overflow, and `+216` phones / `CTR-` refs / `د.ت` figures render cleanly without digit reversal.

### Scenario 7 — Safe Bilingual Print & XSS Test (`SC-006`)
1. Create a client named `Mme. Test <script>alert(1)</script>` and open both **A4 Contrat de Location** and **Reçu de Caisse Officiel**.
2. Switch between `Français`, `العربية`, and `Bilingue` print previews.
3. **Expected:** Literal escaped text renders safely (no script execution), zero emojis on printouts, crisp A4 layout.

### Scenario 8 — Stitch Implementation Verification
1. Run `/verify-implementation` on every built screen/modal/drawer against `stitch_screens/stitch_screens/<folder>/code.html`.
2. Run `npx tsc --noEmit && npm run test && npm run build`.
3. **Expected:** 0 TypeScript errors, 100% unit tests passing, clean production bundle, and PASS verdict on all Stitch verifications.
