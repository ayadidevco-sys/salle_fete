---
name: "stitch-analyze-screen"
description: "Analyze a Manage Salle v2 ('Dar El Fête') Google Stitch HTML export (from stitch_screens/stitch_screens/) BEFORE React 19 + Tailwind v4 implementation to generate a complete screen blueprint: full DOM hierarchy, WCAG AA tokens (dar_el_f_te_design_system.md), typography, single-page overlay mapping, extracted Phosphor icons, bilingual FR/AR i18n keys, RTL logical classes, and spec-kit tasks."
argument-hint: "<html-file-or-screen-name> [feature-id]"
user-invocable: true
disable-model-invocation: false
metadata:
  author: "manage-salle"
  source: "stitch-design-pipeline"
---

# Stitch Screen Analyzer (Manage Salle v2 — Dar El Fête)

## Description
Analyze a downloaded Google Stitch screen export from `stitch_screens/stitch_screens/` **BEFORE** writing any React / TypeScript / Tailwind CSS v4 code. This skill dissects the full DOM hierarchy, Tailwind design tokens, bilingual FR/AR copy, and Phosphor icons to produce an exhaustive blueprint that feeds directly into **spec-kit** (`/speckit-plan`, `/speckit-tasks`, `/speckit-implement`) and guarantees a first-run pass on `/verify-implementation`.

---

## Usage

```bash
/stitch-analyze-screen <html-file-path-or-screen-name> [feature-id]
```

### Examples
```bash
# By screen keyword (auto-detected under stitch_screens/stitch_screens/)
/stitch-analyze-screen tableau_de_bord 001-venue-management-platform
/stitch-analyze-screen reservations_contrats
/stitch-analyze-screen nouveau_contrat
/stitch-analyze-screen detail_contrat
/stitch-analyze-screen planning_des_salles
/stitch-analyze-screen salles_grille_tarifaire
/stitch-analyze-screen haute_saison
/stitch-analyze-screen depenses_charges

# By direct HTML path
/stitch-analyze-screen stitch_screens/stitch_screens/connexion_dar_el_f_te/code.html 001-venue-management-platform
```

---

## Core Philosophy

1. **Full DOM Analysis Before Implementation (MANDATORY):** Never write a React screen, modal, or drawer without first extracting the complete parent-child DOM tree from its Stitch `code.html` and inspecting `screen.png`.
2. **Tokens Over Invention:** Never hardcode hex values or ad-hoc spacing. Resolve every color, font, radius, spacing, and motion token to [`dar_el_f_te_design_system.md`](../../../dar_el_f_te_design_system.md) and [`design-system/manage-salle/MASTER.md`](../../../design-system/manage-salle/MASTER.md).
3. **Extracted Icons ONLY (NEVER Generate SVGs):** Every icon MUST resolve to `stitch_screens/extracted_icons/` (`icons_manifest.json`) or the exact matching `@phosphor-icons/react` import. Never hand-write inline `<svg>` icon paths or use emojis.
4. **Bilingual FR (LTR) + AR (RTL) by Construction:** Every text node becomes an `i18next` key in both `src/i18n/locales/fr/*.json` and `src/i18n/locales/ar/*.json`. Every directional CSS class converts to Tailwind logical properties (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`, `text-end`).
5. **Single-Page Overlay Discipline:** Modals and drawers (`nouveau_contrat`, `d_tail_contrat`, `diteur_de_salle`, `nouveau_client`, `modales_versement`, `ajouter_une_d_pense`) mount over their parent page (Desktop Modal/Drawer -> Mobile Bottom Sheet), stripping any duplicate Stitch sidebar/top bar.

---

## Execution Workflow

### Step 1: Locate & Ingest HTML + Screenshot
1. Resolve the input path or search recursively inside `stitch_screens/stitch_screens/` for matching `code.html` (and root `stitch_screens/stitch_screens/code.html` for the Arabic RTL dashboard reference).
2. Read the entire `code.html` AND visually inspect its sibling `screen.png`.
3. Extract:
   - `<script id="tailwind-config">` (colors, spacing, radii, typography, transitions)
   - Embedded `<style>` rules and Google Fonts links
   - Full semantic DOM tree (`<aside>`, `<header>`, `<main>`, `<section>`, `<table>`, `<form>`, `<dialog>`, sticky panels, print sheets)
4. Resolve active Feature ID from the second argument or `.specify/feature.json` (fallback: latest folder in `specs/`).

---

### Step 2: Full DOM Hierarchy Extraction (Priority 1)
Output the **complete indented DOM tree** of the screen with line numbers, parent-child nesting, grid/flex structure, sibling order, and exact Tailwind layout classes:
- Identify top-level shell vs. page content vs. in-page Modal/Drawer content.
- For overlay screens (`nouveau_contrat`, `d_tail_contrat`, `diteur_de_salle`, `nouveau_client`, `modales_versement`, `ajouter_une_d_pense`), explicitly note which outer wrapper/top bar from Stitch is stripped when mounted inside the shared `Modal` or `Drawer` primitive (and how it adapts to a **Bottom Sheet** on mobile).
- Document every conditional branch (`admin` vs `reception` vs `accountant`, `DRAFT`/`PENDING`/`CONFIRMED`/`COMPLETED`/`CANCELLED`, `CASH`/`CHECK`/`TRANSFER`/`CARD`, empty state, loading skeleton, error banner).

---

### Step 3: Color & Token Audit (`dar_el_f_te_design_system.md`)
Match every extracted Tailwind color class against canonical Dar El Fête tokens:
- **Surfaces:** `canvas` (`#FAFAF9`), `surface` (`#FFFFFF`), `muted` (`#F5F5F4`), `sidebar` (`#1C1917`), `border-default` (`#D6D3D1`), `border-subtle` (`#E7E5E4`)
- **Text:** `text-primary` (`#0C0A09`), `text-secondary` (`#44403C`), `text-muted` (`#57534E`), `on-sidebar` (`#FFFFFF`)
- **Accents:** `primary` (`#1C1917`), `accent-gold` (`#A16207`, hover `#854D0E`, soft `#FEFCE8`, border `#FDE68A`), `accent-navy` (`#1E3A8A`, soft `#EFF6FF`, border `#BFDBFE`)
- **Statuses:** `success` (`#15803D` / `#F0FDF4` / `#BBF7D0`), `warning` (`#B45309` / `#FFFBEB` / `#FDE68A`), `danger` (`#DC2626` / `#FEF2F2` / `#FECACA`)
- **8 Curated Hall Swatches:** `hall-brass` (`#A16207`), `hall-navy` (`#1E3A8A`), `hall-emerald` (`#0F766E`), `hall-burgundy` (`#9F1239`), `hall-plum` (`#6D28D9`), `hall-terracotta` (`#C2410C`), `hall-olive` (`#166534`), `hall-slate` (`#334155`)
Flag any unmapped hex color immediately.

---

### Step 4: Typography, BiDi & Numeric Formatting Audit
Verify every text element against the Dar El Fête type scale:
- Display/Letterhead: `Cormorant Garamond` (FR) / `Amiri` (AR)
- UI Headings & Body: `IBM Plex Sans` (FR, 14px body / 1.5 lh) / `IBM Plex Sans Arabic` (AR, 14px body / 1.65 lh)
- Monospace Data: `IBM Plex Mono` with `tabular-nums whitespace-nowrap`
- **BiDi Isolation Check:** List every TND amount (`TND` / `د.ت`), `+216` phone, CIN, `CTR-`/`REC-` ref, and MF that MUST render inside `<span dir="ltr" className="inline-block tabular-nums whitespace-nowrap">` and use integer **millimes** formatting.

---

### Step 5: RTL Logical Properties & Directional Mirroring Audit
Scan every Tailwind class in the Stitch HTML and produce a conversion table for any physical directional utility found:
- `ml-*` / `mr-*` → `ms-*` / `me-*`
- `pl-*` / `pr-*` → `ps-*` / `pe-*`
- `left-*` / `right-*` → `start-*` / `end-*`
- `text-left` / `text-right` → `text-start` / `text-end`
- `border-l` / `border-r` → `border-s` / `border-e`
- `rounded-l-*` / `rounded-r-*` → `rounded-s-*` / `rounded-e-*`
- `<select>` elements MUST have `pe-9` so labels never collide with chevrons.
- Directional icons (`CaretLeft`, `CaretRight`, `ArrowLeft`, `ArrowRight`, `SignOut`) MUST include `rtl:scale-x-[-1]`.

---

### Step 6: Extracted Icons Audit (`stitch_screens/extracted_icons/`)
1. Extract every Phosphor class (`ph ph-*`, `ph-fill ph-*`, `ph-bold ph-*`) and inline `<svg>` in `code.html`.
2. Cross-reference each icon against `stitch_screens/extracted_icons/icons_manifest.json` (`phosphor/{regular,fill,bold}/*.svg` and `custom_svgs/*.svg`).
3. Output the exact `@phosphor-icons/react` import statement + weight (`regular` / `fill` / `bold`) + size (`16` / `20` / `24`) + `aria-hidden="true"` vs translated `aria-label`.
4. Confirm **zero** hand-drawn inline SVGs and **zero** emojis.

---

### Step 7: Bilingual FR + AR i18n Strings Extraction
1. Extract every visible text node, placeholder, aria-label, badge, and print string from `code.html`.
2. Assign structured `i18next` keys under the feature namespace (e.g., `bookings.filters.statusConfirmed`, `halls.rateMatrix.fullDay`).
3. Produce side-by-side **French (`fr`)** and **Tunisian-appropriate Arabic (`ar`)** JSON entries ready for `src/i18n/locales/fr/<ns>.json` and `src/i18n/locales/ar/<ns>.json`.
4. Ensure all database-backed statuses/methods/slots map from uppercase English enum codes (`CONFIRMED`, `CASH`, `FULL_DAY`) rather than translated DB strings.

---

### Step 8: Component Decomposition, Auth/RBAC & Security Checks
1. Decompose the screen into modular React 19 + TypeScript components (< 300 lines each) under `src/features/<feature>/`:
   - Root Page / Modal / Drawer component
   - Focused subcomponents (`*Filters.tsx`, `*Table.tsx`, `*Form.tsx`, `*Summary.tsx`)
   - Zod validation schema + TanStack Query hooks calling `supabase` (guarded behind Firebase Auth JWT — zero anonymous queries)
2. Verify RBAC visibility & server-enforced restrictions (`admin` / `reception` / `accountant`).
3. If the screen includes printable output (A4 Contract or Cash Receipt), design a safe React `@media print` component supporting `FR | AR | Bilingue` — **zero `document.write()`**.
4. List all required UI states: `Loading`, `Content`, `Empty`, `Error`, `Conflict / Validation`, `Mobile Bottom Sheet`.

---

### Step 9: Save Blueprint & Emit Spec-Kit Tasks
Save the complete analysis blueprint to:
`specs/<feature-id>/stitch-analysis/<screen-slug>.md`

Include ready-to-copy tasks formatted for `specs/<feature-id>/tasks.md`, ending with:
`- [ ] TXXX Run /verify-implementation against stitch_screens/stitch_screens/<folder>/code.html`
