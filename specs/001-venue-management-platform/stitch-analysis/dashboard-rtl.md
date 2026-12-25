# Stitch Screen Analysis: Arabic RTL Executive Dashboard (`code.html` / `screen.png`)

**Source HTML:** `stitch_screens/stitch_screens/code.html`
**Screenshot:** `stitch_screens/stitch_screens/screen.png`
**Feature:** `001-venue-management-platform`
**Role Scope:** `AUTHENTICATED STAFF (admin | reception | accountant)`
**Target Files:** `src/components/ui/LanguageSwitcher.tsx`, `src/app/AppShell.tsx`, `src/features/dashboard/DashboardPage.tsx`

---

## 1. Full DOM Hierarchy (RTL Verification Reference)

```text
div.min-h-screen.flex.flex-col.lg:flex-row (html[lang="ar" dir="rtl"])
├── aside (Right-Anchored Sidebar in RTL, 248px, bg-sidebar #1C1917, border-e)
│   ├── Brand Block (Arabic monogram "ق أ" / "PF" + venue name_ar + subtitle)
│   ├── nav (3 grouped sections: العمليات / المالية / التهيئة)
│   │   ├── Active link: bg-surface text-text-primary + absolute start-0 gold bar (sits on RIGHT edge in RTL!) + fill icon
│   │   └── Inactive links: text-border-default + regular icons + LTR-isolated count badges (18, 3)
│   └── Bottom Staff Profile Card (avatar initials + name + role pill + SignOut icon rtl:scale-x-[-1])
└── div.flex-1.min-w-0.flex.flex-col
    ├── header (sticky top-0, 60px, bg-surface, border-b)
    │   ├── h1 (right side in RTL): "لوحة التحكم"
    │   └── Actions Cluster (left side in RTL): search input + month selector + LanguageSwitcher (العربية | FR) + primary CTA "+ عقد جديد"
    └── main (max-w-[1440px], p-lg lg:p-xl, gap-lg)
        ├── KPI Summary Row (grid-cols-1 sm:grid-cols-2 xl:grid-cols-4, right-to-left reading order)
        │   ├── KPI 1: رقم المعاملات (العقود) — amount + TrendUp rtl:scale-x-[-1] + badge
        │   ├── KPI 2: المبالغ والتسبيقات المقبوضة — amount + progressbar
        │   ├── KPI 3: المبلغ المتبقي للخلاص — amount + clock pill
        │   └── KPI 4: نسبة إشغال القاعات — % + high-season pill + slot ratio
        ├── Analytics Row (12-col: 8 cols Revenue/Collected/Expenses Bar Chart + 4 cols Distinct-Color Hall Donut Chart)
        └── Operations Row (12-col: 8 cols Upcoming Events Table + 4 cols Treasury & 7-Day Cheques Alert Stack)
```

---

## 2. Critical RTL & BiDi Fixes Discovered from Stitch Screenshot (`screen.png`)

> **Visual Bug Found in Raw Stitch HTML:**
> Inside `<p dir="ltr">48 500 د.ت</p>` and the alert stack (`2 200 د.ت`), mixing an RTL currency suffix (`د.ت`) inside a `dir="ltr"` element visually flips the label or splits digits (`د.ت 48 500`, `200 2`).

**Mandatory React Implementation Rule (Fixes BiDi Completely):**
- Render the **numeric value** inside `<span dir="ltr" className="inline-block tabular-nums">48 500</span>` and render the currency unit (`TND` or `د.ت`) **outside** in natural text direction inside a `whitespace-nowrap inline-flex items-baseline gap-1` wrapper — so Arabic ALWAYS reads cleanly as **`48 500 د.ت`** and French as **`48 500 TND`** with zero clipping or digit split!
- Always wrap `+216` phones (`+216 98 123 456`), `CTR-2026-0001`, `REC-2026-0001`, `MF`, and ratios (`18 / 28`) inside `<BiDiText>`.
- Use `rtl:scale-x-[-1]` on `SignOut`, `CaretLeft`, `CaretRight`, `ArrowLeft`, `ArrowRight`, and `TrendUp`.

---

## 3. Typography & Tokens
- Arabic Body: `IBM Plex Sans Arabic`, `14px`, `line-height: 1.65` (applied automatically by `html[lang="ar"] body`).
- Editorial Headings: `Amiri` (`font-display-bilingual`).
- Western Digits (`0–9`): Enforced in `src/utils/currency.ts` and `src/utils/i18nHelpers.ts`.
- Colors: Identical WCAG AA Dar El Fête tokens as French LTR (`#FAFAF9`, `#FFFFFF`, `#F5F5F4`, `#1C1917`, `#A16207`, `#1E3A8A`, `#0F766E`, `#9F1239`).

---

## 4. Extracted Icons Used
`SquaresFour` (fill active), `CalendarBlank`, `FileText`, `Users`, `Bank`, `Receipt`, `Buildings`, `Gear`, `SignOut` (RTL flip), `MagnifyingGlass`, `Calendar`, `CaretDown`, `Plus`, `Coins`, `TrendUp` (RTL flip), `HandCoins`, `HourglassMedium`, `Clock` (fill), `Warning`, `CaretRight` (RTL flip).

---

## 5. Spec-Kit Tasks (Synced with `tasks.md`)
- [X] T027 Analyze root Arabic RTL `code.html` + `screen.png`
- [X] T028 Implement `LanguageSwitcher.tsx` syncing `staff_profiles.preferred_lang`
- [X] T029 Implement `i18nHelpers.ts`
- [X] T030 Add automated Vitest `i18n.test.ts` key-parity test
