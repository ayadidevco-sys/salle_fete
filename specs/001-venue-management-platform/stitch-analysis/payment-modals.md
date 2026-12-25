# Stitch Screen Blueprint: Modales Versement & Reçu Officiel (`payment-modals`)

**Source HTML:** `stitch_screens/stitch_screens/modales_versement_re_u_officiel_complexe_palais_des_f_tes/code.html`
**Screenshot:** `stitch_screens/stitch_screens/modales_versement_re_u_officiel_complexe_palais_des_f_tes/screen.png`
**Feature ID:** `001-venue-management-platform`
**Target Components:**
- `src/features/payments/components/PaymentFormModal.tsx` (Desktop Centered Modal `max-w-lg` -> Mobile Bottom Sheet)
- `src/features/payments/components/ReceiptPreviewModal.tsx` (Desktop Centered Modal `max-w-lg` -> Mobile Bottom Sheet)
- `src/components/print/PrintableCashReceipt.tsx` (Safe React print sheet, `FR | AR | Bilingue`)
- `src/components/print/PrintableContractA4.tsx` (Safe React A4 print sheet, `FR | AR | Bilingue`)

---

## 1. Full DOM Hierarchy — Left Overlay (`PaymentFormModal`)

Strip outer dimmed backdrop wrapper (handled by shared `Modal` primitive).

```
<Modal open size="md" title={t('payments:modal.title')} footer={Cancel + Submit}>
  ├── Transaction Type Segmented Switch (grid-cols-2 p-xs bg-muted border rounded-sm)
  │   ├── PAYMENT button (active: bg-success text-on-success)
  │   └── REFUND button (active: bg-danger text-on-danger)
  ├── Contract Selector + Live Balance Pill (bg-warning-soft text-warning / bg-success-soft)
  │   └── <select> (pe-9) showing CTR-ref, client name, remaining balance (or max refundable)
  ├── 2-col row: Amount (TND, numeric decimal input converted to integer millimes) + Payment Date (date)
  ├── Payment Method Visual Pills (grid-cols-2 sm:grid-cols-4 gap-xs)
  │   ├── CASH (Money)
  │   ├── CHECK (Bank)
  │   ├── TRANSFER (ArrowsLeftRight)
  │   └── CARD (CreditCard)
  ├── Conditional Cheque Details Box (shown ONLY when method === 'CHECK')
  │   ├── bg-muted border border-border-default rounded-md p-md
  │   ├── N° Chèque * (text dir="ltr")
  │   ├── Banque * (select pe-9: BIAT, STB, Amen Bank, Attijari Bank, BNA, UIB, BH Bank, BT, Zitouna, Wifak, Poste TN)
  │   ├── Date d'échéance * (date)
  │   └── Statut initial (select pe-9: PENDING / CLEARED)
  └── Motif / Notes (text input)
</Modal>
```

Error handling:
- Catches PostgreSQL `P0002` / `REFUND_EXCEEDS_PAID` and displays inline translated error banner (`payments:errors.refundExceedsPaid`).

---

## 2. Full DOM Hierarchy — Right Overlay (`ReceiptPreviewModal` + `PrintableCashReceipt`)

```
<Modal open size="md" title={t('print:receipt.modalTitle')} headerAction={FR|AR|Bilingue toggle} footer={Print + Close}>
  └── <PrintableCashReceipt langMode={fr|ar|bi} ... />
      ├── Centered Venue Letterhead (Cormorant Garamond / Amiri display)
      │   ├── Venue Name (+ AR in bi)
      │   ├── Address + Phone (+216 dir="ltr") + Matricule Fiscal (dir="ltr")
      ├── Receipt Number (REC-...) & Date row (dashed border-y, monospace)
      ├── Key-Value <dl>: Client, Phone, Contract & Event Date, Hall, Payment Method (+ Cheque N° & Bank)
      ├── Prominent Highlight Box (bg-success-soft border-success-border for PAYMENT, danger-soft for REFUND)
      │   └── MONTANT VERSÉ / المبلغ المدفوع + MoneyAmount (tabular-nums)
      ├── 3-Column Summary (Total Net | Total Réglé | Reste à régler)
      └── Signature & Cachet Box (dashed border, zero emojis)
</Modal>
```

---

## 3. Safe A4 Contract (`PrintableContractA4.tsx`)
Triggered from `BookingDetailDrawer` (`Print A4` button) inside a clean modal preview with `Français | العربية | Bilingue` toggle:
- Venue letterhead (logo/name, address, phone, MF)
- Contract title + `CTR-YYYY-XXXX` + status badge
- 2-col Parties box: Client (name, CIN, phones, address) & Event (hall, date, slot, event type, guest count)
- Itemized pricing table (Base Hall rate + tier + extras + discount + Net Total)
- Payments ledger summary (paid, pending checks, balance due)
- Contract terms (`venue_settings.contract_terms_fr` / `contract_terms_ar` — plain React text, **zero `dangerouslySetInnerHTML`**)
- Signature & Cachet boxes (Client + Venue)

---

## 4. Extracted Icons (`@phosphor-icons/react`)
`X`, `Money`, `Bank`, `ArrowsLeftRight`, `CreditCard`, `Printer`, `WarningCircle`, `CheckCircle`.
Zero hand-drawn SVGs, zero emojis.
