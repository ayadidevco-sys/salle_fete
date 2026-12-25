---
name: "verify-implementation"
description: "Verify that a Manage Salle v2 ('Dar El Fête') React 19 + TypeScript + Tailwind v4 screen, modal, or drawer matches its Google Stitch HTML export in DOM-to-JSX layout structure (Priority 1), Dar El Fête design tokens & extracted Phosphor icons (Priority 2), and bilingual FR/AR RTL, Firebase+Supabase JWT security & accessibility (Priority 3)."
argument-hint: "<html-file-path> <tsx-file-path> [section-name]"
user-invocable: true
disable-model-invocation: false
metadata:
  author: "manage-salle"
  source: "stitch-design-pipeline"
---

# Verify Implementation (Manage Salle v2 — Dar El Fête)

## Description
Verify that a React 19 + TypeScript + Tailwind CSS v4 component in `F:\manage_salle_project\src\` accurately implements its Google Stitch HTML export from `stitch_screens/stitch_screens/` across **Structure (Priority 1)**, **Visual Tokens & Extracted Icons (Priority 2)**, and **Bilingual FR/AR RTL, Security & Accessibility (Priority 3)**.

## Usage

```bash
/verify-implementation <html-file-path> <tsx-file-path> [section-name]
```

### Examples
```bash
/verify-implementation stitch_screens/stitch_screens/r_servations_contrats_complexe_palais_des_f_tes/code.html src/features/bookings/BookingsPage.tsx

/verify-implementation stitch_screens/stitch_screens/nouveau_contrat_complexe_palais_des_f_tes/code.html src/features/bookings/components/BookingFormModal.tsx "Booking Form Modal"

/verify-implementation stitch_screens/stitch_screens/salles_grille_tarifaire_complexe_palais_des_f_tes/code.html src/features/halls/HallsPage.tsx
```

**Auto-detection:** If paths are omitted or shortened, match the screen folder under `stitch_screens/stitch_screens/` and the component under `src/features/` or `src/components/`.

---

## Priority Rules (FAIL FAST)

### Priority 1 — Structure Verification (MUST PASS FIRST)
- ❌ Elements placed in the wrong parent container or nesting depth compared to Stitch `code.html`
- ❌ Wrong sibling order (e.g., KPI card order, filter strip order, table column order, sticky summary placement)
- ❌ Missing UI sections, fields, badges, or actions present in the Stitch export (e.g., missing CIN field, missing 4×3 `FULL_DAY` column, missing Cheque fields, missing `FR | العربية` switcher)
- ❌ Wrong overlay pattern: Create/Edit/Detail flows navigating away as standalone pages instead of mounting as in-page **Centered Modal** / **End Slide-Over Drawer** (Desktop) -> **Bottom Sheet** (Mobile), OR duplicating the sidebar/top bar inside an overlay
- ❌ Wrong conditional rendering (e.g., showing Admin-only delete/settings actions to `reception` or `accountant`, or failing to hide cheque fields when payment method != `CHECK`)

### Priority 2 — Design System Tokens & Extracted Icons
- ❌ Arbitrary hex colors or legacy v1 colors (`#f59e0b`, `slate-900` AI template) instead of [`dar_el_f_te_design_system.md`](../../../dar_el_f_te_design_system.md) / [`MASTER.md`](../../../design-system/manage-salle/MASTER.md) tokens
- ❌ **Hand-drawn or generated inline `<svg>` icon paths** — EVERY icon MUST come from `stitch_screens/extracted_icons/` (`icons_manifest.json`) or the matching `@phosphor-icons/react` component
- ❌ Emojis (`🎉`, `📍`, `🆔`, `📞`) used as UI icons or inside printed contracts/receipts
- ❌ Missing `tabular-nums whitespace-nowrap` on TND currency figures or wrapping status badges
- ❌ Missing `pe-9` on `<select>` elements causing text/chevron collision
- ❌ All halls painted one color instead of using each hall's `color_hex`

### Priority 3 — Bilingual FR/AR RTL, Security & Accessibility
- ❌ Hardcoded French/Arabic/English UI strings instead of `t('...')` keys present in **both** `src/i18n/locales/fr/` and `src/i18n/locales/ar/`
- ❌ Physical directional Tailwind utilities (`ml-*`, `mr-*`, `pl-*`, `pr-*`, `left-*`, `right-*`, `text-left`, `text-right`, `border-l`, `border-r`) instead of logical properties (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`, `text-end`, `border-s`, `border-e`)
- ❌ Missing `dir="ltr"` BiDi isolation on `+216` phones, `CTR-`/`REC-` refs, MF, and TND numbers
- ❌ Missing `rtl:scale-x-[-1]` on directional icons (`CaretLeft`, `CaretRight`, `ArrowLeft`, `ArrowRight`, `SignOut`)
- ❌ Currency stored/computed as floating-point dinars instead of integer **millimes**
- ❌ Any `window.open().document.write(...)` HTML string interpolation (XSS violation), `window.alert()`, or `window.confirm()`
- ❌ Any unauthenticated Supabase query or usage of `supabase.auth.*` instead of Firebase Auth
- ❌ Missing `focus-visible:ring-2`, `aria-hidden="true"` on decorative icons, `aria-label` on icon-only buttons, `Escape` / focus trap on modals, or `motion-reduce:transition-none`

---

## Execution Outline

1. **Extract Stitch DOM Tree:** Read `<html-file-path>` (and view `screen.png`) and capture exact container hierarchy, grid columns, sibling order, tokens, and Phosphor icons.
2. **Extract React JSX Tree:** Read `<tsx-file-path>` (and imported subcomponents) and map JSX structure, Tailwind classes, icon imports, i18n calls, and conditional role/state branches.
3. **Compare Priority 1 (Structure):** Verify parent-child nesting, sibling sequence, responsive breakpoints, overlay mounting, and conditional states. Record exact HTML and TSX line numbers. **FAIL FAST** if any structural defect exists.
4. **Compare Priority 2 (Tokens & Icons):** Cross-check every color, font, spacing, radius, and icon against `dar_el_f_te_design_system.md` and `stitch_screens/extracted_icons/icons_manifest.json`.
5. **Audit Priority 3 (i18n/RTL, Security & A11y):** Scan for hardcoded strings, physical CSS directions, missing `dir="ltr"` on phones/TND, unsafe `document.write()`, `alert()`/`confirm()`, floating-point money, or missing focus/ARIA attributes.
6. **Output Prioritized PASS / FAIL Report:** Provide exact file line numbers and concrete fixes ordered Priority 1 -> Priority 2 -> Priority 3.

---

## Output Format

```markdown
# Verification Report: <ComponentName>

**Stitch HTML:** `<html-file-path>`
**React Component:** `<tsx-file-path>`

## Summary
- ❌ **Priority 1 — Structure Issues:** X (fix first)
- ⚠️ **Priority 2 — Token & Icon Issues:** Y
- ⚠️ **Priority 3 — RTL / Security / A11y Issues:** Z
- ✅ **Verified Matches:** N

## PRIORITY 1: DOM-to-JSX Structure Comparison
| Element | Expected (Stitch HTML) | Actual (React TSX) | Lines | Status |
| :--- | :--- | :--- | :--- | :---: |

## PRIORITY 2: Design Tokens & Extracted Icons
| Element | Stitch Token / Icon | TSX Implementation | Status |
| :--- | :--- | :--- | :---: |

## PRIORITY 3: Bilingual FR/AR RTL, Security & Accessibility
- [ ] Zero hardcoded UI strings (FR + AR keys verified)
- [ ] Zero physical directional utilities (logical classes only + RTL icon flips)
- [ ] BiDi `dir="ltr"` isolation on phones, refs, and TND millimes amounts
- [ ] Icons strictly from `extracted_icons/` / `@phosphor-icons/react` (zero hand-drawn SVGs or emojis)
- [ ] Zero `document.write()`, `alert()`, `confirm()`, or anonymous Supabase calls
- [ ] Focus rings, ARIA labels, Escape close, and `motion-reduce` verified

## Verdict
❌ **FAIL — FIX REQUIRED** (or ✅ **PASS — READY TO SHIP**)
```
