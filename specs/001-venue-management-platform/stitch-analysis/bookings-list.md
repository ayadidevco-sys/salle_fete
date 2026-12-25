# Stitch Screen Analysis: Réservations & Contrats (`r_servations_contrats_complexe_palais_des_f_tes`)

**Source HTML:** `stitch_screens/stitch_screens/r_servations_contrats_complexe_palais_des_f_tes/code.html`
**Screenshot:** `stitch_screens/stitch_screens/r_servations_contrats_complexe_palais_des_f_tes/screen.png`
**Feature:** `001-venue-management-platform`
**Route:** `/bookings` (Single-Page Workspace with `?action=new`, `?edit=<id>`, `?contract=<id>` overlays)
**Target Files:** `src/features/bookings/{BookingsPage.tsx,components/BookingFilters.tsx,components/BookingsTable.tsx}`

---

## 1. Full DOM Hierarchy (Priority 1)

```text
BookingsPage (rendered inside AppShell — strip duplicate Stitch sidebar & header)
├── section (Filters Card: flex flex-col gap-md)
│   ├── Quick Status Tabs Row (rounded-full pills with counts: Tous, Confirmés, En attente, Solde impayé, Annulés)
│   └── Filter Controls Row (grid/flex: Search input [Client, +216, CIN, CTR-] + Hall Select pe-9 + Event Type Select pe-9 + Month/Date filter + Export CSV + "+ Nouveau Contrat" CTA)
├── section (Table Card: bg-surface border border-border-default rounded-md overflow-hidden)
│   ├── Horizontal scroll wrapper (overflow-x-auto)
│   │   └── table (7 columns, 60px+ comfortable rows):
│   │       ├── RÉF & DATE (CTR-YYYY-XXXX mono LTR + date + slot pill DAY/NIGHT/FULL_DAY)
│   │       ├── SALLE & FÊTE (colored dot = hall.color_hex + hall name + event type pill + guest count)
│   │       ├── CLIENT (full name + phone BiDiText + CIN BiDiText)
│   │       ├── MONTANT NET (MoneyAmount compact + green discount caption if > 0)
│   │       ├── PAIEMENT & SOLDE (progress bar + MoneyAmount remaining due or refunded note)
│   │       ├── STATUT (single-line Badge: CONFIRMED/PENDING/DRAFT/COMPLETED/CANCELLED)
│   │       └── ACTIONS (Eye View, PencilSimple Edit, Printer Print — icon buttons min 36x36 with aria-label)
│   └── Pagination Footer (Affichage X–Y sur Z + CaretLeft / page numbers / CaretRight)
├── BookingFormModal (Wide Centered Modal -> Mobile Bottom Sheet, `?action=new` or `?edit=<id>`)
└── BookingDetailDrawer (End Slide-Over Drawer -> Mobile Bottom Sheet, `?contract=<id>`)
```

## 2. Extracted Icons & Tokens
`MagnifyingGlass`, `DownloadSimple`, `Plus`, `Eye`, `PencilSimple`, `Printer`, `CheckCircle`, `Clock`, `XCircle`, `FileDashed`, `CaretLeft` (RTL flip), `CaretRight` (RTL flip), `CaretDown`. All tokens match `dar_el_f_te_design_system.md`.
