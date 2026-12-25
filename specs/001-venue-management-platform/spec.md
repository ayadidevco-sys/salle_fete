# Feature Specification: Bilingual Celebration Hall Management Platform ("Dar El Fête")

**Feature Directory:** `specs/001-venue-management-platform`
**Created:** 2026-12-24
**Status:** Draft (Validated)
**Input:** Rebuild the Tunisian celebration and wedding hall management system from scratch based on `AGENTS.md` and `PROJECT_PLAN.md` with role-based staff access, bilingual French/Arabic (LTR/RTL) switching, multi-hall slot scheduling, automated seasonal/holiday pricing, client CRM, cashbook and cheque tracking, operating expenses, and printable official contracts and receipts.

---

## User Scenarios & Testing

### User Story 1 — Staff Authentication & Role-Based Access Control (Priority: P1)

Venue owners need all operational and financial data strictly protected behind personal staff credentials so no unauthorized or anonymous visitor can view, alter, or delete contracts, pricing, or cash records, and each team member only sees and performs actions permitted for their role.

**Why this priority:** Without authenticated, role-restricted access, financial records, client identities, and pricing tables are exposed to accidental or unauthorized changes.

**Independent Test:** Attempt to access any operational view or data while signed out (must be blocked and redirected to sign-in), then sign in sequentially as Owner/Admin, Receptionist, and Accountant and verify each role's allowed and blocked actions.

**Acceptance Scenarios:**
1. **Given** an unauthenticated visitor opens the application, **When** they attempt to visit any internal page or request venue data, **Then** they are denied access and presented exclusively with the staff Email/Password sign-in screen (with no public self-registration option).
2. **Given** a Receptionist signs in with valid email and password, **When** they work across the platform, **Then** they can create and edit clients, contracts, and payments and print documents, **And** they cannot modify hall base tariffs, alter venue settings, delete contracts, or access the administration audit log.
3. **Given** an Accountant signs in, **When** they open bookings, payments, cheques, expenses, and dashboard views, **Then** they can view and export financial data **And** all create, edit, and delete controls are blocked.
4. **Given** an Owner/Admin signs in, **When** they open Settings -> Team & Roles, **Then** they can view all staff members, review the role permissions matrix, and activate or deactivate staff access.

---

### User Story 2 — Instant Bilingual French (LTR) & Arabic (RTL) Experience (Priority: P1)

Tunisian reception teams and venue owners routinely alternate between French and Arabic while speaking with clients and printing official paperwork. Staff must be able to switch languages at any moment from the sign-in screen or top bar without losing their place, with the entire interface mirroring cleanly between left-to-right (French) and right-to-left (Arabic).

**Why this priority:** Bilingual support is a core operational requirement that affects every screen, form, calendar, and printed document.

**Independent Test:** Switch between French (`FR`) and Arabic (`العربية`) on every page and overlay, verifying that all labels translate, layout direction flips cleanly, navigation and drawers mirror sides, and phone numbers, reference numbers, and TND amounts remain clearly legible.

**Acceptance Scenarios:**
1. **Given** a user is on the sign-in screen or any operational screen in French (`LTR`), **When** they click the `FR | العربية` language switcher, **Then** the entire interface switches immediately to Arabic (`RTL`), the navigation sidebar moves to the right side, directional arrows mirror, and all visible labels, table headers, badges, and validation messages appear in Arabic.
2. **Given** the interface is in Arabic (`RTL`), **When** viewing Tunisian phone numbers (`+216 98 123 456`), contract references (`CTR-2026-0001`), tax IDs, and currency amounts (`5 000,000 د.ت`), **Then** Western digits (`0–9`) and number/symbol order remain intact without scrambling.
3. **Given** a staff member selects Arabic and signs out, **When** they sign back in on the same device or another device, **Then** their preferred language is preserved automatically.

---

### User Story 3 — Multi-Hall Resource Planning & Double-Booking Prevention (Priority: P1)

Reception staff need a visual monthly and hall-by-hall schedule where each hall has its own distinct color and every day clearly separates Daytime (`Journée`), Night (`Nuit`), and Full Day (`Journée Complète`) slots so they can answer availability inquiries in seconds and never double-book a hall.

**Why this priority:** Preventing double-booked wedding dates is the single most critical business operation of a reception hall complex.

**Independent Test:** View the calendar with bookings across multiple halls and time slots, inspect a date that has both a Daytime and a Night booking in the same hall, and attempt to book a conflicting Full Day or overlapping slot.

**Acceptance Scenarios:**
1. **Given** four configured halls each assigned a distinct color, **When** a receptionist opens the Planning Calendar, **Then** every booked bar in the calendar grid and every legend item displays the hall's own color along with its time-slot indicator (Day, Night, or Full Day).
2. **Given** a hall already has a Daytime booking on a specific date, **When** a receptionist selects that date in the Day Availability Inspector, **Then** the Daytime slot shows the booked client with a shortcut to open the contract, while the Night slot still shows as Available with a quick `+ Réserver` action.
3. **Given** a hall has a confirmed or pending **Full Day** booking on a date, **When** any staff member attempts to create a Daytime, Night, or Full Day booking for that same hall and date, **Then** the system rejects the conflicting booking with a clear explanation.
4. **Given** a hall has an active **Night** booking on a date, **When** a staff member attempts to create a **Full Day** booking on that same hall and date, **Then** the system rejects the overlap.
5. **Given** a booking on a date is marked **Cancelled**, **When** a receptionist checks availability for that hall and slot, **Then** the slot is immediately available for a new booking.

---

### User Story 4 — Single-Page Contracts Management, Automated Pricing & Extras (Priority: P1)

Reception staff need to search, filter, create, edit, and inspect contracts from a single Contracts workspace without losing their search or filter state. Pricing must calculate automatically from the hall's rate card based on date, time slot, high season, weekend, and Tunisian holidays, while allowing add-on services (extras), commercial discounts with a reason, and initial deposit entry.

**Why this priority:** Contract creation, accurate automatic pricing, and modification drive all venue revenue.

**Independent Test:** From the Contracts page, open the New Contract overlay, select a hall, date, time slot, add two extra services, apply a discount, enter an initial deposit, save, re-open the contract in the detail drawer, edit guest count/notes, and verify all totals update accurately without leaving the Contracts page.

**Acceptance Scenarios:**
1. **Given** a receptionist is on the Contracts page with active search or status filters, **When** they click `+ Nouveau Contrat` (or Edit on an existing contract), **Then** a wide modal overlay (or bottom sheet on mobile) opens directly over the Contracts table without navigating away or clearing table filters.
2. **Given** the receptionist selects a hall, an event date, and a time slot (`Journée`, `Nuit`, or `Journée Complète`), **When** the date falls on a Tunisian Public Holiday, High Season, Weekend (Friday/Saturday), or Normal Weekday, **Then** the system applies the highest-priority tier in order (`Holiday > High Season > Weekend > Normal`) directly from that hall's explicit rate card and displays the exact tier label (including dynamically reflecting customized season dates and Day vs. Night labels).
3. **Given** the receptionist adds extra services (e.g., stage lighting, extra security, catering tables) and an optional discount with a reason, **When** quantities or amounts change, **Then** the sticky financial summary immediately recalculates `Base Tariff + Extras Total - Discount = Net Contract Total` and `Net Total - Initial Deposit = Remaining Balance` with 3-decimal millime precision (no rounding errors).
4. **Given** an initial deposit greater than zero is entered at contract creation, **When** the contract is saved, **Then** the contract is assigned the next sequential reference (`CTR-YYYY-XXXX`), its status becomes **Confirmed**, and a linked deposit payment with sequential receipt number (`REC-YYYY-XXXX`) is recorded automatically; if no deposit is entered, the contract saves as **Pending** (or **Draft** if saved as draft).
5. **Given** a receptionist clicks any row in the Contracts table, **When** the Contract Detail Drawer slides open over the table, **Then** they can review client info, pricing breakdown, add-ons, and payment history, edit the contract, record a new payment or refund, change status, or print the official A4 Contract without leaving the Contracts page.

---

### User Story 5 — Payments Cashbook, Post-Dated Cheque Tracking & Official Printable Documents (Priority: P1)

Receptionists and accountants need an accurate financial ledger tracking every cash, cheque, bank transfer, and card payment as well as refunds, with dedicated lifecycle tracking for Tunisian post-dated cheques (`En attente`, `Encaissé`, `Impayé`), CSV export, and clean printable **A4 Rental Contracts** and **Cash Receipts** in French, Arabic, or Bilingual layout.

**Why this priority:** Accurate cash reconciliation, cheque maturity tracking, and clean customer-facing legal/financial printouts are essential to daily venue finances.

**Independent Test:** Record a cash deposit, a post-dated cheque, mark the cheque bounced and observe the contract balance automatically increase, record a partial refund, verify KPI totals match the ledger strictly, export CSV, and preview printed A4 Contract and Cash Receipt in French, Arabic, and Bilingual modes.

**Acceptance Scenarios:**
1. **Given** a contract has multiple payments and a partial refund, **When** viewing the contract or the Accounting ledger, **Then** the contract's Total Paid and Remaining Balance are always derived directly from valid payments (`Cleared/Non-bounced Payments - Refunds`), guaranteeing zero mismatch between the contract balance and the cashbook.
2. **Given** a payment is recorded with method **Cheque**, **When** entering the payment inside the Payment modal, **Then** fields for Cheque Number, Bank Name, Maturity Date (`Date d'échéance`), and Cheque Status (`Pending`, `Cleared`, `Bounced`) appear and are saved; if a cheque is later marked **Bounced**, it stops counting toward collected treasury and automatically restores the contract's remaining balance.
3. **Given** a booking is cancelled, **When** viewing the Accounting ledger and KPI cards, **Then** cancelled-booking payments are clearly distinguished and consistent between the summary totals and ledger rows, and any refund issued to the client is tracked explicitly as a refund transaction.
4. **Given** a staff member clicks Print on a Contract or a Payment Receipt, **When** the print preview opens, **Then** they can choose **Français**, **العربية**, or **Bilingual FR/AR** layout showing venue letterhead, tax ID (`MF`), client details (including CIN), financial breakdown, terms, and signature blocks — completely free of emojis and rendering any special characters entered by users safely as plain text.

---

### User Story 6 — Client CRM Directory & History (Priority: P2)

Reception staff need a dedicated Client directory storing client profiles (Full Name, Primary & Secondary Tunisian Phone Numbers, 8-digit CIN, Email, Address, and internal notes) so repeat clients do not need to be re-typed and staff can immediately see every client's past events, total spend, and unpaid balance.

**Why this priority:** Eliminates duplicate client records, captures mandatory CIN details for Tunisian contracts, and speeds up repeat family bookings.

**Independent Test:** Add a new client via the in-page modal, link them to two bookings, filter by unpaid balance, open their profile panel, and confirm both contracts and aggregate totals appear accurately.

**Acceptance Scenarios:**
1. **Given** a receptionist opens the Clients page, **When** they search by name, `+216` phone, CIN, or email (or toggle "Unpaid balance only"), **Then** matching clients filter immediately with their event count, total billed amount, and remaining balance.
2. **Given** a receptionist clicks a client row, **When** the Client Profile panel updates, **Then** it displays full contact details, CIN, internal staff notes, lifetime financial metrics, chronological contract history, and a `+ Nouvelle Réservation pour ce client` shortcut that pre-fills the contract form.
3. **Given** a receptionist creates a booking for a brand-new client, **When** they use the inline quick-create client option inside the Contract modal, **Then** the client profile is saved automatically to the Client directory and linked to the contract.

---

### User Story 7 — Venue Configuration, Halls, 4×3 Rate Cards, Seasons & Tunisian Holidays (Priority: P2)

Venue owners need a self-service configuration area to manage bilingual venue branding for printed documents, create/edit/archive halls with unique colors and explicit 4-tier × 3-slot rate cards, define multiple high-season date windows, and maintain Tunisian Gregorian (recurring) and Hijri (movable religious) public holidays.

**Why this priority:** Eliminates hardcoded pricing formulas, single-season limitations, and manual yearly holiday edits.

**Independent Test:** Edit venue identity in FR and AR, create a hall with a distinct color and all 12 rates (including Full Day), add a second high-season window and a Hijri holiday, and verify the pricing engine immediately reflects those changes when creating a new contract.

**Acceptance Scenarios:**
1. **Given** an Owner/Admin opens the Halls page and clicks `+ Ajouter une Salle` (or Edit), **When** the Hall Editor Drawer slides open, **Then** they can configure French & Arabic hall names, guest capacity, one of 8 curated distinct hall colors, all 12 prices in a single visible **4 tiers × 3 slots** matrix (`Weekday / Weekend / High Season / Holiday` × `Day / Night / Full Day`), and standard + custom amenities.
2. **Given** a hall has existing past or future bookings, **When** an Admin attempts to remove it, **Then** the system prevents destructive deletion of linked contract history and offers **Archiving** (`is_active = false`), hiding the hall from new bookings while preserving all historical contracts intact.
3. **Given** an Admin opens Settings -> High Seasons & Tunisian Holidays, **When** they add multiple seasonal windows (including single-month ranges or ranges crossing New Year) or add Gregorian recurring / Hijri specific-date holidays (or reset to the official Tunisian holiday list), **Then** new bookings immediately apply the updated rules without code changes.

---

### User Story 8 — Operating Expenses & Live Executive Dashboard (Priority: P2)

Venue owners and accountants need to record operating and event-linked expenses (staff, security, cleaning, utilities, maintenance, catering/decor subcontracting) with optional invoice attachments, and monitor true venue performance on a live Executive Dashboard based on the real current date and selectable period.

**Why this priority:** Turns the app from a simple booking list into a complete venue profitability and cash-flow control center.

**Independent Test:** Record expenses across two categories (one general, one linked to a contract), open the Dashboard, switch periods, and verify KPIs, 6-month Revenue vs. Collected vs. Expenses chart, distinct-color Hall Donut chart, upcoming unpaid events, and cheques maturing within 7 days all compute dynamically from live data.

**Acceptance Scenarios:**
1. **Given** an Owner/Admin opens the Expenses page and clicks `+ Ajouter une Dépense`, **When** they complete the in-page modal (category, amount in TND, date, supplier/label, optional Hall or Contract link, payment method, and optional invoice file attachment), **Then** the expense is saved securely (with any attached invoice accessible only to authenticated staff) and category KPI cards update immediately.
2. **Given** any authorized user opens the Executive Dashboard, **When** the page loads, **Then** all KPIs (Contract Revenue, Cash Collected, Remaining Balance, Slot Occupancy Rate), the 6-month Revenue/Collected/Expenses chart, the Hall Distribution Donut chart (using each hall's real assigned color), Upcoming Events table, and Pending Cheques / Unpaid Alerts reflect real-time records for the selected period — with zero hardcoded dates or static placeholder statistics.

---

### Edge Cases

- **Slot Overlap Matrix:** Booking `Full Day` on a date that already has a `Day` or `Night` booking (or booking `Day`/`Night` when `Full Day` is already active) must be blocked atomically even if two receptionists submit at the exact same second.
- **Single-Month & Cross-Year High Season:** A high-season window starting and ending in the same month (e.g., `July 10 – July 25`) must only match days between 10 and 25 inclusive; a cross-year window (e.g., `December 15 – January 10`) must match December 15–31 and January 1–10 accurately.
- **Guest Count Over Capacity:** Entering a guest count exceeding the selected hall's maximum capacity displays a clear inline warning so staff do not accidentally overbook hall capacity.
- **Overpayment & Over-Refund Guard:** Recording a payment exceeding the contract's remaining balance warns the user explicitly; recording a refund exceeding the contract's net paid amount is blocked.
- **Bounced Cheque Reversal:** Changing a cheque's status from `Cleared` or `Pending` to `Bounced` removes it from collected totals, restores the contract's remaining balance, and flags the cheque under Treasury Alerts.
- **Historical Data Protection:** Archiving a hall or cancelling a contract never deletes historical payments, receipts, or audit records; contracts referencing archived halls continue displaying the real hall name.
- **Special Characters & Injection Safety:** Entering HTML or script characters (e.g., `<script>`, quotes, ampersands) in client names, venue addresses, or payment notes renders strictly as harmless literal text in every view, CSV export, and printable document.
- **Mobile & Tablet Ergonomics:** On narrow viewports, all modals and slide-over drawers adapt smoothly into scrollable Bottom Sheets with zero horizontal page overflow in both LTR and RTL modes.

---

## Requirements

### Functional Requirements

- **FR-001 (Authenticated Access Only):** The system MUST require valid personal staff Email/Password sign-in before displaying any venue screen or returning any operational data; anonymous access MUST be rejected universally.
- **FR-002 (Role-Based Permissions):** The system MUST enforce three staff roles — `Admin`, `Reception`, and `Accountant` — at both the data-access boundary and the interface, restricting destructive mutations, tariff/settings edits, staff management, and audit log viewing to `Admin`, allowing operational booking/client/payment entry for `Reception`, and enforcing read-only access for `Accountant`.
- **FR-003 (Staff Session & Deactivation):** An `Admin` MUST be able to view staff accounts and deactivate a staff member so they can no longer access operational data.
- **FR-004 (Bilingual Runtime Switching):** The system MUST provide an instant `FR | العربية` language switcher on the sign-in screen and persistent top bar that switches all UI copy, labels, validation messages, dates, and document direction (`LTR` ↔ `RTL`) without page reload and persists the user's preference.
- **FR-005 (BiDi & Numeric Integrity):** The system MUST display Western numerals (`0–9`) in both French and Arabic, isolate phone numbers (`+216`), contract/receipt codes, tax IDs, and currency figures in left-to-right reading order inside RTL layouts, and prevent currency amounts or status badges from wrapping across lines.
- **FR-006 (Integer Millime Precision):** The system MUST store and compute all Tunisian Dinar monetary values with exact 3-decimal millime precision (`1 TND = 1 000 millimes`) without floating-point rounding drift, displaying `TND` in French and `د.ت` in Arabic.
- **FR-007 (Venue Branding & Bilingual Print Headers):** `Admin` users MUST be able to configure venue name, tagline, address, phone, email, Matricule Fiscal (`MF`), logo, contract/receipt reference prefixes, and contract terms in both French and Arabic, with live header preview.
- **FR-008 (Hall Portfolio & Archiving):** `Admin` users MUST be able to create, edit, reorder, and archive halls with French/Arabic names and descriptions, guest capacity, one of 8 curated distinct hall colors, and standard plus custom amenities. Halls linked to existing contracts MUST be archived rather than hard-deleted.
- **FR-009 (Explicit 4×3 Rate Cards):** Each hall MUST store explicit prices for all 12 combinations of 4 rate tiers (`Normal Weekday`, `Weekend Fri/Sat`, `High Season`, `Public Holiday`) × 3 time slots (`Day`, `Night`, `Full Day`), editable together in a single matrix with no hidden formula overrides.
- **FR-010 (Multiple Seasons & Tunisian Holidays):** `Admin` users MUST be able to configure multiple active/inactive high-season date windows and manage Tunisian public holidays supporting both recurring Gregorian national holidays and specific-date Hijri religious holidays, plus a one-click reset to official Tunisian national holidays.
- **FR-011 (Automated Pricing Engine):** When creating or editing a booking, the system MUST calculate the recommended base price automatically from the selected hall's rate card using strict priority (`Holiday > High Season > Weekend > Normal`) for the chosen time slot, dynamically describing the matched tier, season, and slot.
- **FR-012 (Multi-Hall Planning Calendar):** The system MUST display a monthly grid and a hall-by-hall timeline view color-coded by each hall's unique color, showing distinct Day/Night/Full-Day indicators, subtle Holiday/High-Season markers, and a Day Availability Inspector displaying both Daytime and Night availability per hall with direct `+ Réserver` and `Voir contrat` actions.
- **FR-013 (Atomic Double-Booking Prevention):** The system MUST prevent overlapping active (non-cancelled) bookings for the same hall and date according to full slot-conflict rules (`Full Day` conflicts with `Day`, `Night`, and `Full Day`; `Day` conflicts with `Day` and `Full Day`; `Night` conflicts with `Night` and `Full Day`), enforced atomically even under concurrent submissions.
- **FR-014 (Single-Page Contracts Workspace):** Staff MUST be able to search, filter (by status, unpaid balance, hall, event type, date range), paginate, create, edit, inspect, and cancel contracts from a single Contracts page using an in-page Create/Edit modal and a Slide-Over Detail Drawer (adapting to Bottom Sheets on mobile) while preserving table filters.
- **FR-015 (Contract Extras & Discounts):** Each contract MUST support itemized add-on services (label, quantity, unit price) and an optional commercial discount with a recorded reason, deriving `Net Total = Base + Extras - Discount`.
- **FR-016 (Sequential Reference Numbering):** The system MUST automatically assign unique sequential business identifiers to every contract (`CTR-YYYY-XXXX`) and every payment/refund transaction (`REC-YYYY-XXXX`).
- **FR-017 (Client CRM):** Staff MUST be able to create, edit, search (by name, `+216` phone, 8-digit CIN, email), and filter clients, view each client's complete contract history and unpaid balance, and launch a pre-filled booking directly from a client profile or create a new client inline during booking.
- **FR-018 (Derived Payment Balances):** Each contract's Total Paid and Remaining Balance MUST be computed dynamically from its ledger of payments and refunds (excluding bounced cheques), never stored as an independently editable number that can drift out of sync.
- **FR-019 (Payments, Refunds & Cheque Lifecycle):** Authorized staff MUST be able to record payments and refunds via `Cash`, `Cheque`, `Bank Transfer`, or `Card`, record Tunisian cheque metadata (cheque number, bank name, maturity date, status: `Pending` / `Cleared` / `Bounced`), update cheque statuses, filter by period/method/status, and export filtered records to CSV.
- **FR-020 (Official Printable Contracts & Receipts):** Staff MUST be able to preview and print an official **A4 Rental Contract** from any booking and an official **Cash Receipt** from any payment in **French**, **Arabic**, or **Bilingual FR/AR** layout without unsafe raw HTML injection or decorative emojis.
- **FR-021 (Operating & Event-Linked Expenses):** `Admin` users MUST be able to record, edit, filter, and export operating expenses by category (`Staff`, `Security`, `Cleaning`, `Utilities`, `Maintenance`, `Catering`, `Decor`, `Other`), payment method, and optional Hall or Contract link, with optional private invoice attachment accessible only to authenticated staff.
- **FR-022 (Live Executive Dashboard):** The Dashboard MUST display real-time KPIs for a selectable period (Contract Revenue, Net Cash Collected, Remaining Balance, Slot Occupancy Rate), a 6-month Revenue vs. Collected vs. Expenses comparison chart, a Hall Distribution chart matching each hall's assigned color, upcoming events with unpaid balances, and alerts for cheques maturing soon or upcoming unpaid events.
- **FR-023 (Audit Trail):** Significant administrative and financial mutations (contract creation/edit/cancellation, payment/refund recording, cheque status changes, tariff edits, staff role changes) MUST be recorded in an admin-viewable audit log identifying the acting staff member and timestamp.
- **FR-024 (Consistent Confirmation & Feedback):** All destructive or irreversible actions (cancelling a contract, archiving a hall, deleting an expense/holiday, deactivating staff) MUST use accessible in-app confirmation dialogs and non-blocking toast notifications — never native browser alert/confirm popups.

### Key Entities

- **Staff Profile:** Authenticated team member with unique identifier, full name, email, assigned role (`Admin`, `Reception`, `Accountant`), preferred language (`fr`/`ar`), and active status.
- **Venue Settings:** Singleton establishment profile holding bilingual venue name, tagline, address, contact phone/email, Matricule Fiscal (`MF`), logo, sequential prefixes, and bilingual contract terms.
- **Hall:** Bookable celebration space with bilingual name/description, maximum guest capacity, distinct display color, active/archived flag, sort order, linked amenities, and 12-entry rate card.
- **Rate Card Entry:** Explicit price in millimes for one Hall × Rate Tier (`Normal`, `Weekend`, `High Season`, `Holiday`) × Time Slot (`Day`, `Night`, `Full Day`).
- **Season & Public Holiday:** Configurable high-season date windows (day/month start to end) and Tunisian national/religious holidays (bilingual name, Gregorian recurring or Hijri specific date).
- **Client:** Customer record holding full name, primary and secondary phone numbers, 8-digit CIN, email, address, and internal notes.
- **Booking (Contract):** Sequential contract (`CTR-YYYY-XXXX`) linking one Hall and one Client on a specific date and time slot, capturing event type, guest count, applied pricing tier, base price, itemized extras, discount and reason, net total, lifecycle status (`Draft`, `Pending`, `Confirmed`, `Completed`, `Cancelled`), notes, and acting staff references.
- **Booking Extra:** Itemized add-on line belonging to a Booking (label, quantity, unit price in millimes).
- **Payment / Refund:** Sequential financial transaction (`REC-YYYY-XXXX`) linked to a Booking with transaction type (`Payment` or `Refund`), amount in millimes, method (`Cash`, `Cheque`, `Transfer`, `Card`), payment date, optional cheque fields (number, bank, due date, status), notes, and recording staff reference.
- **Expense:** Operating or event-linked cost entry capturing category, label, amount in millimes, payment method, date, optional Hall/Booking link, optional private receipt attachment, notes, and recording staff reference.
- **Audit Log Entry:** Immutable record of who performed which create/update/cancel/status action on which entity and when.

---

## Assumptions & Scope Boundaries

### Assumptions
- **Currency & Locale:** All financial operations are denominated in Tunisian Dinars (`TND` / `د.ت`, 3 decimal millimes) using Western digits (`0–9`) in both French and Arabic modes.
- **Staff Provisioning:** This is an internal venue management platform; staff accounts are provisioned by the venue Owner/Admin rather than via public self-sign-up.
- **Primary Devices:** Reception and administration staff work primarily on desktop/laptop screens (`>= 1024px`) and occasionally on tablets or mobile phones (where modals and drawers convert to bottom sheets).
- **Official Tunisian Holidays:** Default seed list covers Tunisian national recurring Gregorian holidays; movable Hijri religious holidays (Aïd El Fitr, Aïd El Idha, Mouled, Ras El Am El Hijri) are added/updated annually via Settings.

### Out of Scope (v1)
- Public customer-facing online booking or online card payment gateway checkout.
- Automated SMS/WhatsApp reminders (may be added in a future phase).
- Multi-venue SaaS tenant billing / subscription management (v1 serves one venue complex with multiple halls).

---

## Success Criteria

### Measurable Outcomes

- **SC-001 (Zero Unauthorized Access):** 100% of unauthenticated requests for any operational record or stored invoice are denied with zero leaked rows, and 100% of role-restricted actions are blocked for unauthorized staff roles.
- **SC-002 (Zero Double-Bookings):** 0 overlapping active bookings can be created for the same hall and date across all `Day` / `Night` / `Full Day` combinations, even under simultaneous multi-device reception use.
- **SC-003 (100% Financial Reconciliation):** For every contract and every accounting reporting period, the displayed contract balance, payment ledger sum, and dashboard cash KPI reconcile to the exact millime (`0.000 TND` discrepancy) across payments, refunds, and bounced cheques.
- **SC-004 (Fast Reception Booking Workflow):** A trained receptionist can verify hall availability on the calendar, create a complete contract with client details, extras, discount, and initial deposit, and open the printable A4 contract in under 90 seconds without leaving the Contracts workspace.
- **SC-005 (Complete Bilingual & RTL Parity):** 100% of screens, overlays, tables, validation messages, and printable contracts/receipts render accurately in both French (`LTR`) and Arabic (`RTL`) with zero untranslated strings, zero horizontal page overflow, and zero scrambled phone numbers or currency figures.
- **SC-006 (Visual & Document Print Quality):** 100% of official A4 Rental Contracts and Cash Receipts print cleanly on standard paper with complete venue tax identity (`MF`), client CIN, itemized financial totals, zero decorative emojis, and safe rendering of any special text characters.
- **SC-007 (Real-Time Decision Visibility):** Venue owners can identify monthly net cash flow (Collected minus Expenses), upcoming unpaid balances, and post-dated cheques maturing within 7 days within 5 seconds of opening the Dashboard.
- **SC-008 (Zero Historical Data Loss):** Archiving any hall or cancelling any contract preserves 100% of prior contracts, receipts, and financial audit history with zero "Unknown Hall" or orphaned records.
