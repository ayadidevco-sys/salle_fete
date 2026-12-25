# Security Repair Guide — Dar El Fête (`manage_salle_project`)

Generated from the Cloudflare Unit Review report:
`C:\Users\taher\security-audit-skill\manage_salle_project\run-1\FINAL-REPORT.md`

- **Audit Baseline:** **28 confirmed findings** (`0` Critical, `2` High, `10` Medium, `16` Low) + `1` non-security data-integrity note (`F-d66babe8ee`).
- **Workflow:** Each step below will be implemented **one at a time after your confirmation**. Mark `[x]` as each step is completed and verified.

---

## Pre-Check Decision (Required Before Step 2)

- [x] **Accountant RBAC decision:** **Option A — Read-only** (strictly matches `PROJECT_PLAN.md`; only `admin` can update cheque statuses).

---

## Step 1 — Staff Provisioning CLI Hardening (High + Low)
**Status:** `[x] Done` *(code + Firebase Console settings verified)*  
**Findings covered:** `F-48e21bc628` (High, conditional), `F-1fccf97548` (Low)  
**Target file:** `scripts/create-staff.ts`

### Fixes
1. Fail closed when `firebaseAuth.getUserByEmail(email)` finds an existing account unless `--update-existing` is explicitly passed.
2. When `--update-existing` is supplied, call:
   - `firebaseAuth.updateUser(uid, { password, emailVerified: true })`
   - `firebaseAuth.revokeRefreshTokens(uid)`
3. Replace plaintext `--password <arg>` CLI flag with a masked interactive TTY prompt (plus `--password-stdin` fallback for non-interactive use) so passwords never leak in `process.argv` or shell history.
4. **Manual Firebase Console action:** Disable Email/Password self sign-up if public registration is not required (`Firebase Console → Authentication → Settings → User actions → uncheck Enable create (sign-up)`).

### Verification
- Run `npx tsc --noEmit` and review `scripts/create-staff.ts` CLI usage check.

---

## Step 2 — SQL Migration: Lock Down `payments` Ledger & Cheque Statuses (High + Medium + Low)
**Status:** `[x] Done` *(saved in `007_security_hardening.sql` — apply to Supabase after Step 6)*  
**Findings covered:** `F-a745f3c64e` (High), `X-d0edba071e` (Medium), `X-af5ef98551` (Medium), `X-edd60dae2a` (Low)  
**Target file:** `supabase/migrations/007_security_hardening.sql` (Part A)

### Fixes
1. `REVOKE UPDATE ON public.payments FROM authenticated;` and `GRANT UPDATE (check_status) ON public.payments TO authenticated;`.
2. Replace `payments_staff_update` policy so `reception` cannot update `payments` (allow `admin` — and `accountant` if Option B is chosen).
3. Add a `BEFORE UPDATE` trigger rejecting changes to any column except `check_status` and rejecting updates on non-`CHECK` payments.
4. Update `payments_staff_insert` (and `validate_payment_and_refund()`) so non-admin `CHECK` inserts **must** have `check_status = 'PENDING'`.
5. In `validate_payment_and_refund()`, reject `PAYMENT` when parent `bookings.status NOT IN ('PENDING', 'CONFIRMED')` and reject `REFUND` when parent `bookings.status IN ('DRAFT', 'COMPLETED')`.

---

## Step 3 — SQL Migration: Refund Cap Race Fix & `bookings_with_balance` View (Medium)
**Status:** `[x] Done` *(saved in `007_security_hardening.sql` — apply to Supabase after Step 6)*  
**Findings covered:** `F-bc23032c49` (Medium), `X-3b95f7fcdb` (Medium)  
**Target file:** `supabase/migrations/007_security_hardening.sql` (Part B)

### Fixes
1. Update `validate_payment_and_refund()`:
   - Acquire `pg_advisory_xact_lock` per `booking_id` (both `OLD` and `NEW` if changed).
   - Count **only cleared** payments/refunds: `(p.method <> 'CHECK' OR p.check_status = 'CLEARED')`.
   - Fire trigger on `BEFORE INSERT OR UPDATE OF booking_id, tx_type, amount_millimes, method, check_status`.
   - Verify net paid `>= 0` on both `REFUND` inserts and `PAYMENT` updates (prevents bouncing a cheque below refunded total).
2. Recreate `public.bookings_with_balance` (`security_invoker = true`) so `total_paid_millimes` only credits/subtracts **non-CHECK** rows and **CLEARED** `CHECK` rows (keeping `pending_checks_millimes` separate).

---

## Step 4 — SQL Migration: Close `audit_logs` Forgery (Medium)
**Status:** `[x] Done` *(saved in `007_security_hardening.sql` — apply to Supabase after Step 6)*  
**Findings covered:** `F-e9e1b6e00f` (Medium)  
**Target file:** `supabase/migrations/007_security_hardening.sql` (Part C)

### Fixes
1. `DROP POLICY IF EXISTS "audit_logs_staff_insert" ON public.audit_logs;`
2. `REVOKE INSERT, UPDATE, DELETE ON public.audit_logs FROM authenticated;`
3. Keep `audit_logs` writable solely by `SECURITY DEFINER` triggers (`public.log_audit_event()`).
4. Attach `trg_audit_booking_extras` (`AFTER INSERT OR UPDATE OR DELETE ON public.booking_extras`).

---

## Step 5 — SQL Migration: Protect `booking_extras`, Lifecycle, Archived Halls & Pricing Integrity (Medium + Low)
**Status:** `[x] Done` *(saved in `007_security_hardening.sql` Part D — apply to Supabase after Step 6)*  
**Findings covered:** `F-2262e0197d` (Medium), `F-dc72fd96b6` (Medium), `X-b1aa5ba70e` (Medium), `X-a86223ed0b` (Medium), `F-09fb531ffc` (Medium), `X-afe55584d7` (Low), plus optional atomic RPC addressing `F-d66babe8ee`  
**Target file:** `supabase/migrations/007_security_hardening.sql` (Part D)

### Fixes
1. `booking_extras` triggers:
   - `BEFORE INSERT OR UPDATE OR DELETE`: block mutations when parent `bookings.status IN ('COMPLETED', 'CANCELLED')` for non-admins; reject changing `booking_id` on `UPDATE`.
   - `AFTER INSERT OR UPDATE OR DELETE`: atomically recompute `bookings.extras_total_millimes` and `bookings.total_price_millimes`.
2. `bookings` lifecycle & archived-hall trigger:
   - Reject `hall_id` referencing `halls.is_active = false` on new bookings or hall reassignment.
   - Lock `COMPLETED`/`CANCELLED` bookings against non-admin edits and enforce valid status transitions.
   - Reject lowering `total_price_millimes` below cleared net paid amounts.
3. Server-side pricing RPC `public.save_booking_atomic(...)` (optional/recommended):
   - Recomputes `applied_tier`, `base_price_millimes`, `extras_total_millimes`, and `total_price_millimes` from `hall_rate_cards`, `seasons`, `holidays`, and `booking_extras`.
   - Wraps client creation (optional), booking save, extras replacement, and initial deposit payment in one atomic transaction.

---

## Step 6 — SQL Migration: Sequential References, Attribution & `staff_profiles` Lock (Low)
**Status:** `[x] Done` *(saved in `007_security_hardening.sql` Part E — ready to run in Supabase SQL Editor!)*  
**Findings covered:** `F-3f5d83ea40` (Low), `F-522652e5c8` (Low), `F-5c867b0fca` (Low), `X-7114dc5282` (Low), `X-bf3c50e0b1` (Low)  
**Target file:** `supabase/migrations/007_security_hardening.sql` (Part E)

### Fixes
1. `assign_booking_reference()` and `assign_receipt_number()`: unconditionally assign sequential codes on `INSERT` and reject modifications on `UPDATE`.
2. `BEFORE INSERT` / `BEFORE UPDATE` triggers on `clients`, `bookings`, and `payments`:
   - `INSERT`: force `created_at := now()`, enforce `created_by` / `recorded_by := public.current_firebase_uid()`, and on `bookings` force `updated_at := now()` and `updated_by := NULL`.
   - `UPDATE`: preserve `OLD.created_at` and `OLD.created_by`, and on `bookings` force `updated_by := public.current_firebase_uid()`.
3. `BEFORE UPDATE` trigger on `staff_profiles`: reject changes to any column other than `preferred_lang` when `public.current_app_role() <> 'admin'`.

> **Manual action after Steps 2–6:** Paste and run `supabase/migrations/007_security_hardening.sql` in **Supabase SQL Editor**.

---

## Step 7 — Auth & TanStack Query Cache Clearing on Sign-Out (Low)
**Status:** `[x] Done`  
**Findings covered:** `F-8617147ebd` (Low), `F-c3d7c337f7` (Low)  
**Target files:** `src/features/auth/AuthContext.tsx`, `src/app/AppShell.tsx`

### Fixes
1. Call `await queryClient.cancelQueries(); queryClient.clear();` in `AuthContext.tsx`:
   - Inside `signOut()`.
   - On every negative `onIdTokenChanged` branch (signed out, `missingClaim`, `inactiveProfile`).
   - Whenever `firebaseUser.uid` changes from the previous user.
2. Call `queryClient.clear()` in `AppShell.tsx` `handleSignOut()` before navigating to `/login`.

---

## Step 8 — Payments, Bookings & RBAC UI Sync (Medium + Low)
**Status:** `[x] Done`  
**Findings covered:** `X-d0edba071e`, `F-e9e1b6e00f`, `F-09fb531ffc`, `X-afe55584d7`, `X-edd60dae2a`, `F-d66babe8ee`  
**Target files:**
- `src/features/payments/components/PaymentFormModal.tsx`
- `src/features/payments/PaymentsPage.tsx`
- `src/features/payments/usePayments.ts`
- `src/features/bookings/components/BookingDetailDrawer.tsx`
- `src/features/bookings/components/BookingsTable.tsx`
- `src/features/bookings/components/BookingFormModal.tsx`
- `src/features/bookings/bookings.schema.ts`
- `src/features/expenses/ExpensesPage.tsx`
- `src/features/settings/components/StaffRolesTab.tsx`

### Fixes
1. Lock `check_status` to `'PENDING'` (hidden/disabled) for `reception` in `PaymentFormModal.tsx` and filter eligible bookings by `status` and `tx_type`.
2. Remove redundant client-side `audit_logs` inserts from `usePayments.ts`.
3. Align `accountant` UI permissions (`PaymentsPage.tsx`, `ExpensesPage.tsx`, `StaffRolesTab.tsx`) with your Pre-Check Decision.
4. Hide/disable Edit on `COMPLETED` / `CANCELLED` bookings for non-admins (`BookingDetailDrawer.tsx`, `BookingsTable.tsx`).
5. Validate `preselectedHallId` against `activeHalls` in `BookingFormModal.tsx`.
6. Check `tndToMillimes(values.depositTnd) > 0` instead of raw `values.depositTnd > 0`, and validate `check_due_date` (`YYYY-MM-DD`) in `bookings.schema.ts`.

---

## Step 9 — Cheque Refund Guards in Dashboard & Payments KPIs (Low)
**Status:** `[x] Done`  
**Findings covered:** `X-3bbf350f44` (Low), `X-229cf27e79` (Low)  
**Target files:** `src/features/dashboard/useDashboardMetrics.ts`, `src/features/payments/components/PaymentKpiRow.tsx`

### Fixes
1. In `useDashboardMetrics.ts`, move `if (p.method === 'CHECK' && p.check_status !== 'CLEARED') return s;` **before** `if (p.tx_type === 'REFUND') return s - p.amount_millimes;` in both reducers.
2. In `PaymentKpiRow.tsx`, guard the `isRefund` subtraction with `if (!isBounced && !isPendingCheck)`.

---

## Step 10 — Input Validation, CSV Hardening & Storage Receipt Cleanup (Low)
**Status:** `[x] Done`  
**Findings covered:** `F-d5aea6a6e8` (Low), `F-5faae9762d` (Low), `F-31df4c7b7d` (Low), `F-0b958b9ad2` (Low)  
**Target files:**
- `src/features/calendar/CalendarPage.tsx`
- `src/features/calendar/DayAvailabilityPanel.tsx`
- `src/features/clients/clients.schema.ts`
- `src/utils/csv.ts`
- `src/features/expenses/useExpenses.ts`
- `src/features/expenses/ExpensesPage.tsx`

### Fixes
1. Validate `/calendar?date=` against `/^\d{4}-\d{2}-\d{2}$/` in `CalendarPage.tsx` and build navigation query strings with `new URLSearchParams(...)` in `DayAvailabilityPanel.tsx`.
2. Bound client email with `.max(254)` and use linear-time regex `/^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/` in `clients.schema.ts`.
3. Harden `sanitizeCsvCell()` in `src/utils/csv.ts` against leading whitespace/newlines/control chars (`/^[\s\x00-\x1f]*[=+\-@]|^[\t\r\n]/`) and normalize embedded newlines (plus unit tests).
4. In `useExpenses.ts` (+ `ExpensesPage.tsx`), remove `receipt_url` from Storage when deleting an expense, remove replaced `existingReceiptUrl` after a successful update, and clean up newly uploaded objects if the DB write fails.

---

## Step 11 — Final Verification & Optional Re-Audit
**Status:** `[ ] In progress (automated checks passed; manual SQL run pending)`

1. `[ ]` Apply `supabase/migrations/007_security_hardening.sql` in **Supabase SQL Editor**.
2. `[x]` Run `npx tsc --noEmit`, `npm test -- --run` (`6/6` files, `24/24` tests), and `npm run build` (exit `0`).
3. `[ ]` Smoke-test `reception` vs `admin` permissions (payments, cheques, `audit_logs`, archived halls, terminal bookings, `staff_profiles`).
4. `[ ]` Verify sign-out → sign-in clears TanStack Query cache & `⌘K` search results.
5. `[ ]` *(Optional)* Re-run Cloudflare security audit using `--baseline C:\Users\taher\security-audit-skill\manage_salle_project\run-1\report\baseline.json`.
