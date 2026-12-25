# Stitch Blueprint: Paramètres — Établissement & Impression (`settings-venue`)
**Source:** `stitch_screens/stitch_screens/param_tres_administration_complexe_palais_des_f_tes/code.html`
**Target:** `src/features/settings/SettingsPage.tsx`, `src/features/settings/components/VenueIdentityTab.tsx`

## Structure
- Top bar: title + save status badge (`CheckCircle`).
- Horizontal pill tablist: `Établissement & Impression` | `Haute Saison & Jours Fériés (TN)` | `Équipe & Rôles`.
- Split 7/5 grid:
  - Left 7 cols: Bilingual name/tagline/address, phone (`dir="ltr"`), email, matricule fiscal, contract/receipt prefixes, bilingual contract terms, `FloppyDisk` Save button.
  - Right 5 cols: Live Document Header Preview with `FR | AR` switcher (uses `font-display` / `font-display-bilingual` + `BiDiText`).
