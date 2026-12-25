# Stitch Screen Analysis: Create / Edit Booking Contract Modal (`nouveau_contrat_complexe_palais_des_f_tes`)

**Source HTML:** `stitch_screens/stitch_screens/nouveau_contrat_complexe_palais_des_f_tes/code.html`
**Screenshot:** `stitch_screens/stitch_screens/nouveau_contrat_complexe_palais_des_f_tes/screen.png`
**Feature:** `001-venue-management-platform`
**Overlay Pattern:** **Wide Centered Modal (`size="xl"`) on Desktop -> Bottom Sheet on Mobile** mounted over `/bookings` *(strip duplicate Stitch top bar)*
**Target Files:** `src/features/bookings/components/{BookingFormModal.tsx,InlineAvailabilityCalendar.tsx,BookingExtrasEditor.tsx}`

---

## 1. Full DOM Hierarchy (Priority 1)

```text
Modal (size="xl", title="Nouveau Contrat" / "Modifier le Contrat", footer=Annuler + Enregistrer Brouillon + Valider le Contrat)
└── form (grid grid-cols-1 lg:grid-cols-12 gap-lg items-start)
    ├── Left Column (lg:col-span-8 flex flex-col gap-md)
    │   ├── Conflict Banner (when P0001 BOOKING_SLOT_CONFLICT or client-side overlap detected)
    │   ├── Card 1 — Client (Searchable existing client Select/Input + "+ Nouveau client rapide" toggle -> inline Full Name, Phone, Secondary Phone, CIN, Email)
    │   ├── Card 2 — Salle, Date & Créneau
    │   │   ├── Hall Cards Grid (2 cols, colored dot = hall.color_hex, capacity, current tier price)
    │   │   ├── Time Slot Segmented Control (DAY Sun | NIGHT Moon | FULL_DAY CalendarCheck)
    │   │   ├── InlineAvailabilityCalendar (light calm grid: available white, conflicting crimson line-through, navy dot Holiday, brass dot High Season)
    │   │   └── 2-col row: Event Type Select (pe-9) + Guest Count Input (with capacity warning badge)
    │   ├── Card 3 — Prestations & Options (BookingExtrasEditor: label, qty, unit price TND, subtotal, trash icon, "+ Ajouter une option")
    │   └── Card 4 — Acompte Initial & Notes (hidden when editing existing booking; shows deposit TND, Payment Method Select, conditional CHECK fields [N° Chèque, Banque, Échéance], Notes textarea)
    └── Right Column (lg:col-span-4 lg:sticky lg:top-0)
        └── Financial Summary Card (bg-muted border border-border-default border-t-[3px] border-t-accent-gold rounded-md p-lg)
            ├── Applied Tier Badge (dynamic Holiday/Season/Weekend/Normal + matched name)
            ├── Selected Hall & Date summary
            ├── Line items: Tarif Salle Base + Total Options & Extras + editable Remise (TND) + Motif input
            ├── Total Net Contrat (MoneyAmount bold large)
            ├── Initial Deposit (minus) -> Reste à régler (MoneyAmount warning/success)
            └── Resulting Status Pill (CONFIRMED if deposit > 0 else PENDING)
```

## 2. Extracted Icons & Tokens
`UserPlus`, `MagnifyingGlass`, `Sun`, `Moon`, `CalendarCheck`, `CaretLeft` (RTL flip), `CaretRight` (RTL flip), `Plus`, `Trash`, `WarningCircle`, `CheckCircle`, `Clock`.
