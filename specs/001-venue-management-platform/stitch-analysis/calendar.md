# Stitch Screen Analysis: Planning des Salles (`planning_des_salles_complexe_palais_des_f_tes`)

**Source HTML:** `stitch_screens/stitch_screens/planning_des_salles_complexe_palais_des_f_tes/code.html`
**Screenshot:** `stitch_screens/stitch_screens/planning_des_salles_complexe_palais_des_f_tes/screen.png`
**Feature:** `001-venue-management-platform`
**Route:** `/calendar?view=month|timeline&month=YYYY-MM&date=YYYY-MM-DD`
**Role Scope:** `AUTHENTICATED STAFF (admin/reception can "+ Réserver"; accountant read-only)`
**Target Files:** `src/features/calendar/{CalendarPage.tsx,MonthGrid.tsx,HallTimelineView.tsx,DayAvailabilityPanel.tsx,useCalendarData.ts}`

---

## 1. Full DOM Hierarchy (Priority 1)

```text
CalendarPage (rendered inside AppShell — strip duplicate Stitch sidebar & header)
├── section (Calendar Control Bar: bg-surface border border-border-default rounded-md p-md shadow-card flex flex-col gap-md)
│   ├── Top Row (flex flex-wrap items-center justify-between gap-md)
│   │   ├── Left Group (flex flex-wrap items-center gap-md)
│   │   │   ├── View Segmented Control (Mois | Timeline Salles)
│   │   │   └── Month Pager (< CaretLeft rtl:scale-x-[-1] | Month Year | > CaretRight rtl:scale-x-[-1] | Aujourd'hui)
│   │   └── Right Group: Toggleable Hall Filter Pills (dynamic from active halls, colored dot = hall.color_hex, aria-pressed)
│   └── Legend Row (pt-sm border-t border-border-subtle flex flex-wrap items-center gap-lg text-text-muted)
│       └── Sun (Jour), Moon (Nuit), CalendarCheck (Journée Complète), navy hairline (Haute Saison), navy dot (Jour Férié)
└── section (Split Scheduling Workspace: grid grid-cols-1 lg:grid-cols-12 gap-lg items-start)
    ├── Month Mode (lg:col-span-8): MonthGrid
    │   ├── Weekday Header (7 cols Mon–Sun, bg-muted border-b)
    │   └── Day Cells Grid (7 cols, 42 cells = 6 weeks or dynamic 5/6 weeks, border-e border-b border-border-subtle)
    │       ├── High-Season Indicator: border-t-2 border-accent-navy
    │       ├── Selected Date: bg-accent-gold-soft ring-2 ring-inset ring-accent-gold
    │       ├── Today Date: subtle font-bold accent-gold badge on day number
    │       ├── Holiday Dot: w-2 h-2 rounded-full bg-accent-navy with title tooltip
    │       └── Compact Booking Bars (dynamic bg = hall.color_hex, white text, Sun/Moon/CalendarCheck 12px + client last name)
    ├── Timeline Mode (lg:col-span-8 or full width above Inspector): HallTimelineView
    │   └── Horizontal scrollable resource matrix (Rows = Active Halls with color dot, Cols = Days of month with split DAY/NIGHT pills)
    └── aside (lg:col-span-4): DayAvailabilityPanel
        ├── Selected Date Header (weekday + full date localized + Holiday pill with Star icon when matching)
        └── Per-Hall Availability Cards (border border-border-default rounded-sm overflow-hidden flex)
            ├── Leading color bar (w-1.5, backgroundColor = hall.color_hex)
            └── Content (hall name + capacity pers.)
                ├── IF FULL_DAY booking -> merged Navy soft banner (CalendarCheck + Client + event type + MoneyAmount + Voir contrat)
                └── ELSE -> 2 separate rows (Journée + Nuit):
                    ├── Booked -> icon + slot + client + event type + MoneyAmount + Voir contrat link
                    └── Free -> icon + slot + "· Disponible" (success) + "+ Réserver" button (admin/reception only)
```

---

## 2. Token & Logical Property Fixes from Raw Stitch HTML
- Replace `divide-x divide-border-subtle` with cell-level `border-e border-b border-border-subtle` for flawless RTL borders.
- Apply `hall.color_hex` dynamically via inline `style={{ backgroundColor: hall.color_hex }}` on booking bars, filter dots, and inspector stripes (works for all 8 curated swatches + future halls!).
- Use `<MoneyAmount compact />` so `8 900 TND` / `8 900 د.ت` never wraps mid-number.
- Default month & selected date use **real current date `new Date()`** (never hardcoded July 2026).

---

## 3. Extracted Icons Used
`CaretLeft` (RTL flip), `CaretRight` (RTL flip), `Sun`, `Moon`, `CalendarCheck`, `Star`, `Plus`.

---

## 4. Spec-Kit Tasks (Synced with `tasks.md`)
- [X] T031 Analyze `planning_des_salles_complexe_palais_des_f_tes/code.html`
- [X] T032 Create `fr/calendar.json` and `ar/calendar.json`
- [X] T033 Implement `useCalendarData.ts`
- [X] T034 Implement `MonthGrid`, `HallTimelineView`, `DayAvailabilityPanel`, `CalendarPage`
- [X] T035 Run `/verify-implementation` on `CalendarPage.tsx` (PASS after replacing fallback hex with CSS token & mapping `Season` fields)
