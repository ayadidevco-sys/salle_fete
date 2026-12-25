# Stitch Screen Blueprint: Comptabilité, Caisse & Chèques (`payments`)

**Source HTML:** `stitch_screens/stitch_screens/comptabilit_caisse_ch_ques_complexe_palais_des_f_tes/code.html`
**Screenshot:** `stitch_screens/stitch_screens/comptabilit_caisse_ch_ques_complexe_palais_des_f_tes/screen.png`
**Feature ID:** `001-venue-management-platform`
**Target Route:** `/payments` (`src/features/payments/PaymentsPage.tsx`)

---

## 1. Full DOM Hierarchy (Priority 1)

Outer Stitch `<aside>` sidebar and `<header>` lang switcher are provided by `AppShell.tsx` (strip duplicate shell). Page content mounts inside `<main>`:

```
<div className="flex flex-col gap-lg">
  ├── Page Header Bar (title + period selector + Export CSV + primary + Enregistrer Paiement CTA)
  │   ├── h1 (headline-lg): t('payments:title')
  │   └── actions cluster (flex-wrap gap-sm)
  │       ├── Select period (pe-9, month switcher: current month, prev months, all)
  │       ├── Button secondary (DownloadSimple): t('payments:actions.exportCsv')
  │       └── Button primary (Plus): t('payments:actions.recordPayment') [hidden for unauthorized]
  │
  ├── section.PaymentKpiRow (grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-md items-stretch)
  │   ├── Card 1 (HERO Obsidian Stone: bg-primary text-on-primary border-text-secondary)
  │   │   ├── label (text-accent-gold-border) + Vault icon
  │   │   ├── MoneyAmount net treasury collected (cash + cleared checks + transfer + card - refunds)
  │   │   └── subtitle (text-border-default)
  │   ├── Card 2 (surface): Espèces (CASH) + Money icon (text-success) + tx count
  │   ├── Card 3 (surface): Chèques Bancaires + warning pill ("N en attente") + total + upcoming due summary
  │   └── Card 4 (surface): Virements & TPE (TRANSFER + CARD) + CreditCard icon (text-accent-navy) + tx count
  │
  ├── section.FilterPanel (bg-surface border border-border-default rounded-md p-md flex flex-col gap-md)
  │   ├── Tablist (border-b border-border-subtle pb-md flex-wrap gap-xs)
  │   │   ├── Tab 'journal': Journal des Encaissements
  │   │   ├── Tab 'cheques': Échéancier des Chèques
  │   │   └── Tab 'refunds': Remboursements
  │   └── Filter Strip (grid grid-cols-1 md:grid-cols-12 gap-sm)
  │       ├── md:col-span-6: Search input (MagnifyingGlass at start-3, ps-9)
  │       ├── md:col-span-3: Payment method Select (pe-9)
  │       └── md:col-span-3: Cheque status Select (pe-9)
  │
  └── section.LedgerTable (bg-surface border border-border-default rounded-md overflow-hidden)
      ├── Tab 'journal' / 'refunds' -> PaymentsLedgerTable
      │   └── cols: Reçu N°, Date, Client & Contrat (link to /bookings?contract=ID), Type badge, Mode, Chèque & Statut, Montant (end), Action Reçu
      └── Tab 'cheques' -> ChequesTrackerTable
          └── cols: Reçu N°, Client & Contrat, Banque / N° Chèque, Échéance, Statut (inline PENDING -> CLEARED/BOUNCED), Montant (end), Action Reçu
</div>
```

Overlays mounted in-page on `/payments`:
- `PaymentFormModal` (Desktop Centered Modal `520px` -> Mobile Bottom Sheet, `?action=new&booking=<id>`)
- `ReceiptPreviewModal` (Desktop Centered Modal `480px` -> Mobile Bottom Sheet, `Français | العربية | Bilingue` + `window.print()`)

---

## 2. Color & Token Audit (`dar_el_f_te_design_system.md`)
- Hero KPI card: `bg-primary text-on-primary border-text-secondary`, accent `text-accent-gold-border`
- Standard KPI cards: `bg-surface border-border-default rounded-md`
- Icons: `Vault` (`text-accent-gold-border`), `Money` (`text-success`), `CreditCard` (`text-accent-navy`)
- Status badges: `CLEARED` / `PAYMENT` -> `success`; `PENDING` -> `warning`; `BOUNCED` / `REFUND` -> `danger`
- Zero unmapped hex colors.

---

## 3. Typography, BiDi & Numeric Rules
- All amounts rendered via `<MoneyAmount millimes={...} />` (`dir="ltr"` on digits only, integer millimes, `tabular-nums whitespace-nowrap`).
- `REC-YYYY-XXXX`, `CTR-YYYY-XXXX`, check numbers, `+216` phones wrapped in `<BiDiText>`.
- Refund amounts display `prefix="- "` in `text-danger`.

---

## 4. Extracted Icons (`@phosphor-icons/react`)
From `icons_manifest.json`:
`Vault`, `Money`, `CreditCard`, `Bank`, `Receipt`, `DownloadSimple`, `Plus`, `MagnifyingGlass`, `Printer`, `X`, `CheckCircle`, `WarningCircle`, `Clock`, `ArrowCounterClockwise`.
Zero hand-drawn SVGs, zero emojis.

---

## 5. Security, RBAC & Print Safety
- All queries via Firebase JWT Supabase client (`payments` joined with `bookings` + `clients` + `halls`).
- `admin` and `accountant` can record payments/refunds and update cheque statuses; `reception` can record payments (respecting RLS policies in `004_views_and_rls.sql`).
- CSV export uses `exportToCsv()` with formula-injection protection and UTF-8 BOM.
- Receipt printing uses pure React `@media print` component (`PrintableCashReceipt.tsx`) — **zero `document.write()`**.
