---
name: "Dar El Fête — Manage Salle"
description: "Warm stone and antique brass bilingual (FR/AR) hospitality design system for Manage Salle venue, booking, and accounting operations."
---

# Design System Master — Manage Salle ("Dar El Fête")

> **Generated with:** `ui-ux-pro-max` (Luxury/Premium Brand #33 + Hotel/Hospitality #38 + Minimalism & Swiss Style + Bilingual Google Fonts + WCAG AA Contrast Rules)
> **Scope:** Global Source of Truth for all screens, components, Stitch generations, and printable documents in `F:\manage_salle_project`.
> **Languages:** Bilingual **French (`fr`, LTR)** & **Arabic (`ar`, RTL)** with instant runtime switching.

---

## 1. Visual Direction & Philosophy

- **Style Priority:** Minimalism & Swiss Functional Clarity + Luxury Hospitality Editorial Warmth
- **Mood:** Calm, authoritative, tactile, warm stone and antique brass — built for busy receptionists, venue owners, and accountants who stare at schedules and cashbooks all day.
- **Anti-Patterns (STRICTLY FORBIDDEN):**
  - Generic dark-slate + bright neon orange (`#f59e0b`) AI templates
  - Solid neon-colored calendar cells or `7px` micro-labels
  - Repeated 150px hero banners at the top of every internal screen
  - Emojis (`🎉`, `📍`, `🆔`, `📞`) used as UI icons or on official receipts/contracts
  - Hardcoded single color for all halls on Calendar or Donut charts
  - Directional CSS utilities (`ml-*`, `mr-*`, `pl-*`, `pr-*`, `left-*`, `right-*`, `text-left`, `text-right`) that break Arabic RTL mode

---

## 2. Color System (WCAG AA Verified)

### 2.1 Core Surfaces & Text Tokens

| Token | Hex | Role | Contrast Notes |
|---|---|---|---|
| `--bg-canvas` | `#FAFAF9` | App background canvas (Warm Alabaster) | Soft warm neutral, zero glare |
| `--bg-surface` | `#FFFFFF` | Cards, tables, drawers, modals (Pure White) | Crisp separation via border |
| `--bg-muted` | `#F5F5F4` | Table headers, secondary panels, input hover (Soft Stone) | Subtle grouping |
| `--bg-sidebar` | `#1C1917` | Left/Right navigation rail & dark KPI card (Obsidian Stone) | `#FFFFFF` text = 17.8:1 |
| `--border-default` | `#D6D3D1` | Card & input outer borders (Warm Stone) | Clear 3:1 UI boundary |
| `--border-subtle` | `#E7E5E4` | Table row dividers & internal separators | Calm structure |
| `--text-primary` | `#0C0A09` | Headings, primary data, amounts (Deep Ink) | 19.5:1 on white |
| `--text-secondary` | `#44403C` | Body text, form labels (Warm Charcoal) | 9.9:1 on white |
| `--text-muted` | `#57534E` | Captions, table headers, placeholders (Slate Stone) | 7.3:1 on white (WCAG AAA) |

### 2.2 Brand & Semantic Accents

| Token | Hex | On-Color | Soft Tint Bg | Soft Tint Border | Usage |
|---|---|---|---|---|---|
| `--accent-primary` | `#1C1917` | `#FFFFFF` | `#F5F5F4` | `#D6D3D1` | Primary structural actions, sidebar active shell |
| `--accent-gold` | `#A16207` | `#FFFFFF` | `#FEFCE8` | `#FDE68A` | **Signature Hospitality CTA** (WCAG AA adjusted from `#CA8A04`), hover `#854D0E` |
| `--accent-navy` | `#1E3A8A` | `#FFFFFF` | `#EFF6FF` | `#BFDBFE` | Hospitality info, high-season tags, secondary trust highlights |
| `--status-success` | `#15803D` | `#FFFFFF` | `#F0FDF4` | `#BBF7D0` | Confirmed bookings, paid totals, cleared cheques |
| `--status-warning` | `#B45309` | `#FFFFFF` | `#FFFBEB` | `#FDE68A` | Pending quotes, deposits due, pending cheques |
| `--status-danger` | `#DC2626` | `#FFFFFF` | `#FEF2F2` | `#FECACA` | Cancelled, overdue balance, bounced cheques, delete confirmations |

### 2.3 Curated Distinct Hall Palette (DB-Backed `halls.color_hex`)

Every hall selects one distinct color from these 8 WCAG-tested swatches and uses it consistently across **Calendar bars, Donut chart slices, Booking hall dots, and Hall card accent bars**:

| Swatch Name | Hex | Suggested Hall |
|---|---|---|
| Antique Brass | `#A16207` | Grande Salle Impériale |
| Mediterranean Navy | `#1E3A8A` | Palais Les Carthage |
| Emerald Oasis | `#0F766E` | Espace Elyssa & Jasmine |
| Velvet Burgundy | `#9F1239` | Salon Royal Hammamet |
| Royal Plum | `#6D28D9` | Extra Hall 5 |
| Terracotta Clay | `#C2410C` | Extra Hall 6 |
| Olive Forest | `#166534` | Extra Hall 7 |
| Deep Slate | `#334155` | Extra Hall 8 |

```yaml
colors:
  canvas: "#FAFAF9"
  on-canvas: "#0C0A09"
  surface: "#FFFFFF"
  on-surface: "#0C0A09"
  muted: "#F5F5F4"
  on-muted: "#44403C"
  sidebar: "#1C1917"
  on-sidebar: "#FFFFFF"
  border-default: "#D6D3D1"
  border-subtle: "#E7E5E4"
  text-primary: "#0C0A09"
  text-secondary: "#44403C"
  text-muted: "#57534E"
  primary: "#1C1917"
  on-primary: "#FFFFFF"
  accent-gold: "#A16207"
  on-accent-gold: "#FFFFFF"
  accent-gold-hover: "#854D0E"
  accent-gold-soft: "#FEFCE8"
  accent-gold-border: "#FDE68A"
  accent-navy: "#1E3A8A"
  on-accent-navy: "#FFFFFF"
  accent-navy-soft: "#EFF6FF"
  accent-navy-border: "#BFDBFE"
  success: "#15803D"
  on-success: "#FFFFFF"
  success-soft: "#F0FDF4"
  success-border: "#BBF7D0"
  warning: "#B45309"
  on-warning: "#FFFFFF"
  warning-soft: "#FFFBEB"
  warning-border: "#FDE68A"
  danger: "#DC2626"
  on-danger: "#FFFFFF"
  danger-soft: "#FEF2F2"
  danger-border: "#FECACA"
  hall-brass: "#A16207"
  hall-navy: "#1E3A8A"
  hall-emerald: "#0F766E"
  hall-burgundy: "#9F1239"
  hall-plum: "#6D28D9"
  hall-terracotta: "#C2410C"
  hall-olive: "#166534"
  hall-slate: "#334155"
```

---

## 3. Bilingual Typography System (FR + AR)

Uses the unified **IBM Plex** family so switching between French (`LTR`) and Arabic (`RTL`) keeps identical optical weight, height, and line rhythm with zero layout jump.

```css
@import url('https://fonts.googleapis.com/css2?family=Amiri:wght@700&family=Cormorant+Garamond:wght@600;700&family=IBM+Plex+Mono:wght@500;600&family=IBM+Plex+Sans+Arabic:wght@400;500;600;700&family=IBM+Plex+Sans:wght@400;500;600;700&display=swap');
```

| Role | French (`html[lang="fr"]`) | Arabic (`html[lang="ar"]`) | Size / Weight / Line-Height |
|---|---|---|---|
| **Editorial Display** (Login, A4 Contract Header) | `Cormorant Garamond`, serif | `Amiri`, serif | `28px–36px` / `700` / `1.2` |
| **Page Title (`<h1>`)** | `IBM Plex Sans`, sans-serif | `IBM Plex Sans Arabic`, sans-serif | `22px` / `600` / `1.3` |
| **Section Heading (`<h2>`)** | `IBM Plex Sans`, sans-serif | `IBM Plex Sans Arabic`, sans-serif | `16px` / `600` / `1.4` |
| **Body & Table Cells** | `IBM Plex Sans`, sans-serif | `IBM Plex Sans Arabic`, sans-serif | `14px` / `400–500` / `1.5` (Arabic `1.65`) |
| **Labels & Badges** | `IBM Plex Sans`, sans-serif | `IBM Plex Sans Arabic`, sans-serif | `12px` / `600` / `1.3` (`whitespace-nowrap`) |
| **TND Currency, Phones, Refs** | `IBM Plex Mono`, monospace | `IBM Plex Mono`, monospace (`dir="ltr"`) | `tabular-nums`, `whitespace-nowrap` |

Icons: Phosphor Icons

```yaml
typography:
  display-lg:
    fontFamily: "Cormorant Garamond"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: -0.5px
  display-lg-mobile:
    fontFamily: "Cormorant Garamond"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: -0.25px
  display-ar:
    fontFamily: "Amiri"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 1.2
  headline-lg:
    fontFamily: "IBM Plex Sans"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 1.3
  headline-md:
    fontFamily: "IBM Plex Sans"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 1.4
  body-md:
    fontFamily: "IBM Plex Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.5
  body-ar:
    fontFamily: "IBM Plex Sans Arabic"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 1.65
  label-sm:
    fontFamily: "IBM Plex Sans"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 1.3
  mono-md:
    fontFamily: "IBM Plex Mono"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 1.4
```

### BiDi / Isolation Rules for Arabic Mode
- Always wrap phone numbers (`+216 98 123 456`), contract/receipt codes (`CTR-2026-0001`), matricule fiscal (`1234567/A/M/000`), and TND numeric figures in `<span dir="ltr" class="inline-block tabular-nums whitespace-nowrap">` so RTL punctuation never flips digits or `+` signs.

---

## 4. Spacing, Density & Elevation (`--density 7`)

- **Base Rhythm:** 8px grid (`4, 8, 12, 16, 20, 24, 32px`).
- **CSS Variables:**
  ```css
  :root {
    --space-xs: 4px;
    --space-sm: 8px;
    --space-md: 16px;
    --space-lg: 24px;
    --space-xl: 32px;
    --radius-sm: 8px;
    --radius-md: 12px;
    --radius-lg: 16px;
    --header-height: 60px;
    --sidebar-width: 248px;
    scroll-padding-top: 76px; /* Focus Not Obscured under sticky header */
  }
  ```
- **Elevation:** Prefer crisp `1px solid var(--border-default)` + ultra-subtle `0 1px 2px rgba(12, 10, 9, 0.04)` over heavy blurred drop shadows. Modals/Drawers use `rgba(12, 10, 9, 0.45)` backdrop scrim.
- **No Giant Repeated Banners:** Every operational page opens directly with a compact 60px sticky top bar (page title + search + language toggle `FR | عربي` + primary CTA), putting KPIs, calendars, and tables immediately above the fold.

```yaml
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  header-height: 60px
  sidebar-width: 248px

rounded:
  sm: 8px
  DEFAULT: 8px
  md: 12px
  lg: 16px
  full: 9999px
```

---

## 5. Icons & RTL Mirroring Rules

- **Library:** **Phosphor Icons (`@phosphor-icons/react`)** exclusively.
- **Weights:** `weight="regular"` (`1.5px` optical stroke) for all standard UI icons; `weight="fill"` reserved strictly for the active sidebar nav icon and status indicators.
- **Sizes:** `16px` (inline/table/button), `20px` (nav/header/KPI), `24px` (empty states/modal header).
- **Accessibility:**
  - Decorative icon next to text -> `aria-hidden="true"`
  - Icon-only button -> mandatory translated `aria-label` + minimum `40px × 40px` hit target (`44px × 44px` on touch devices).
- **RTL Mirroring:** Directional icons (`CaretLeft`, `CaretRight`, `ArrowLeft`, `ArrowRight`, `SignOut`) MUST apply `rtl:scale-x-[-1]`. Non-directional icons (checkmarks, calendar, clock, money, building) do NOT flip.

---

## 6. Interaction, Motion & Accessibility Contract

- **Focus Ring:** Always `focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#A16207] focus-visible:ring-offset-2` (never remove outline without replacement).
- **Motion:** Subtle, fast state transitions (`150ms–220ms ease-out`), never layout-shifting transforms. Always support `motion-reduce:transition-none motion-reduce:animate-none`.
- **Forms:** Every input has an explicit `<label htmlFor>`, inline Zod validation messages in the active language (`fr` or `ar`), and a focused error summary on multi-field submit failure.
- **Tables & Badges:** Never let status pills or TND currency amounts wrap across two lines (`whitespace-nowrap`). Wrap tables in horizontal scroll containers on smaller viewports and preserve `select` chevron clearance (`pe-9`).
- **Modals & Drawers:** Trap keyboard focus, close on `Escape`, and restore focus to the triggering element on close. Never use `window.alert()` or `window.confirm()`.

```yaml
motion:
  state-change:
    duration: 150ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 220ms
    delay: 0ms
    timingFunction: ease-out
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: ease-out
```

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Table** → `@components/table.html` — `table-standard`, `table-interactive`, `table-selectable`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
