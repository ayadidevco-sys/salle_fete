# Data Access, RLS, Storage & Provisioning Contracts

**Feature:** `specs/001-venue-management-platform`

---

## 1. Authentication & Zero-Anon Boundary Contract

### 1.1 Supabase Client Initialization (`src/lib/supabase.ts`)
- Client MUST be initialized with the Firebase JWT `accessToken` callback:
  - Returns `await auth.currentUser.getIdToken(false)` when signed in.
  - Returns `null` when signed out (which maps to Postgres `anon`, rejected with `401`/`403` because `anon` holds zero privileges).
- Client MUST NEVER invoke `supabase.auth.*` methods.
- All TanStack Query hooks MUST set `enabled: Boolean(user && hasAuthenticatedClaim)` so zero unauthenticated HTTP calls are ever fired by the UI.

### 1.2 PostgreSQL Identity Helpers
- `public.current_firebase_uid() RETURNS text`: returns `auth.jwt() ->> 'sub'`.
- `public.is_active_staff() RETURNS boolean`: confirms `EXISTS (SELECT 1 FROM public.staff_profiles WHERE firebase_uid = current_firebase_uid() AND is_active = true)`.
- `public.current_app_role() RETURNS text`: resolves active role from `staff_profiles` (matching `firebase_uid` and `is_active = true`), cross-checked with JWT `app_role`.

---

## 2. Role-Based RLS Policy Matrix (`TO authenticated` ONLY)

`anon` has **DENY ALL** (`REVOKE ALL` on schema, tables, sequences, functions, and storage).

| Table / Resource | `admin` | `reception` | `accountant` |
|---|---|---|---|
| `staff_profiles` | `SELECT`, `INSERT`, `UPDATE` | `SELECT` own row only, `UPDATE` own `preferred_lang` | `SELECT` own row only, `UPDATE` own `preferred_lang` |
| `venue_settings` | `SELECT`, `UPDATE` | `SELECT` | `SELECT` |
| `halls`, `amenities`, `hall_amenities`, `hall_rate_cards` | `SELECT`, `INSERT`, `UPDATE`, `DELETE` | `SELECT` | `SELECT` |
| `seasons`, `holidays` | `SELECT`, `INSERT`, `UPDATE`, `DELETE` | `SELECT` | `SELECT` |
| `clients` | `SELECT`, `INSERT`, `UPDATE`, `DELETE` | `SELECT`, `INSERT`, `UPDATE` | `SELECT` |
| `bookings`, `booking_extras` | `SELECT`, `INSERT`, `UPDATE`, `DELETE` | `SELECT`, `INSERT`, `UPDATE` | `SELECT` |
| `bookings_with_balance` (View) | `SELECT` | `SELECT` | `SELECT` |
| `payments` | `SELECT`, `INSERT`, `UPDATE` | `SELECT`, `INSERT`, `UPDATE` (cheque status / notes) | `SELECT` |
| `expenses` | `SELECT`, `INSERT`, `UPDATE`, `DELETE` | `SELECT` | `SELECT` |
| `audit_logs` | `SELECT`, `INSERT` | `INSERT` (own `actor_uid`) | *(denied)* |
| Storage `expense-receipts` (private) | `SELECT`, `INSERT`, `DELETE` | `SELECT` | `SELECT` |

> **Ownership & Immutability Checks:**
> - On `INSERT` to `clients`, `bookings`, `payments`, `expenses`, `audit_logs`, `WITH CHECK` enforces `created_by / recorded_by / actor_uid = public.current_firebase_uid()`.
> - Deleting `payments` is disabled for all roles via RLS (financial ledger immutability: corrections use `REFUND` or `BOUNCED` cheque status).

---

## 3. Domain Error Code Contract

| Postgres Code / Message | Meaning | Frontend UX Handling |
|---|---|---|
| `P0001` / `BOOKING_SLOT_CONFLICT` | Overlapping active booking on `(hall_id, event_date)` | Inline conflict alert banner inside Booking Form Modal (translated FR/AR) + highlight conflicting slot |
| `P0002` / `REFUND_EXCEEDS_PAID` | Refund exceeds net paid amount on contract | Inline validation error on Payment/Refund amount field |
| `23503` (FK violation on delete) | Attempted hard delete of hall/client/booking with dependent rows | Prompt user to Archive Hall / Cancel Booking instead |
| `42501` (Insufficient privilege / RLS) | Missing `role: 'authenticated'` claim, deactivated staff, or forbidden role action | Show translated "Accès non autorisé" toast; if deactivated, sign out cleanly |

---

## 4. Storage Contract (`expense-receipts`)

- **Bucket:** `expense-receipts` (`public: false`, max file size `5 MB`, allowed MIME types: `application/pdf`, `image/jpeg`, `image/png`, `image/webp`).
- **Path format:** `{YYYY}/{MM}/{expense_id}/{sanitized_filename}`.
- **Access:** Authenticated staff generate short-lived signed URLs (`createSignedUrl(path, 300)`) on demand — never expose public URLs.

---

## 5. Staff Provisioning CLI Contract (`scripts/create-staff.ts`)

Local admin utility run by the venue owner (uses Firebase Admin service account JSON stored outside git + Supabase secret key via local env):
- **Inputs:** `--email`, `--password`, `--name`, `--role <admin|reception|accountant>`, `--lang <fr|ar>`
- **Steps:**
  1. Create (or fetch existing) Firebase Auth Email/Password user.
  2. Call `getAuth().setCustomUserClaims(uid, { role: 'authenticated', app_role: role })`.
  3. Upsert matching row into `public.staff_profiles` with `firebase_uid = uid`, `full_name`, `email`, `app_role`, `preferred_lang`, `is_active = true`.
  4. Print verification summary (never printing secrets or passwords).
