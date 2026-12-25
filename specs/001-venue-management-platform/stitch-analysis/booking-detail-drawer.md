# Stitch Screen Analysis: Booking Detail & A4 Contract Drawer (`d_tail_contrat_ctr_2026_014_complexe_palais_des_f_tes`)

**Source HTML:** `stitch_screens/stitch_screens/d_tail_contrat_ctr_2026_014_complexe_palais_des_f_tes/code.html`
**Screenshot:** `stitch_screens/stitch_screens/d_tail_contrat_ctr_2026_014_complexe_palais_des_f_tes/screen.png`
**Feature:** `001-venue-management-platform`
**Overlay Pattern:** **End-Side Slide-Over Drawer (`size="xl"`, right in LTR / left in RTL) -> Bottom Sheet on Mobile** mounted over `/bookings` *(strip duplicate Stitch top bar)*
**Target File:** `src/features/bookings/components/BookingDetailDrawer.tsx`

---

## 1. Full DOM Hierarchy (Priority 1)

```text
Drawer (size="xl", title=booking.client_name, subtitle=reference_code, headerBadge=StatusBadge)
├── Top Action Bar (Modifier [admin/reception], Enregistrer Paiement [Phase 7 hook], Imprimer Contrat A4 [Phase 7 hook], Annuler l'événement [ConfirmDialog], Supprimer [admin ConfirmDialog])
├── Overview Strip (4 compact metric tiles: Date & Créneau, Salle & Invités, Total Contrat Net + Discount, Solde Restant Dû + % progressbar)
└── Split Content (grid grid-cols-1 xl:grid-cols-12 gap-lg)
    ├── Left (xl:col-span-7 flex flex-col gap-md)
    │   ├── Client Profile Card (Name, CIN BiDiText, Primary/Secondary Phones BiDiText, Address)
    │   ├── Pricing & Extras Breakdown Table (Base Hall Tariff + each extra row + Discount row + Net Total)
    │   └── Payments & Refunds Ledger Table (Receipt N° REC-, Date, Method, Cheque Status badge, MoneyAmount, empty state when none)
    └── Right (xl:col-span-5)
        └── Compact A4 Contract Preview Card (venue header + MF + Parties + Totals + Terms + Signature boxes; Phase 7 replaces with full PrintableContractA4 with FR/AR/Bilingue switcher)
```

## 2. Extracted Icons & Tokens
`PencilSimple`, `Money`, `Printer`, `Trash`, `XCircle`, `CalendarBlank`, `Clock`, `CheckCircle`, `IdentificationCard`, `Phone`, `MapPin`. Zero `document.write()` — all print rendering uses safe escaped React JSX.
