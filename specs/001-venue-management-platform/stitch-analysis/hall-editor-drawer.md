# Stitch Blueprint: Éditeur de Salle Drawer (`hall-editor-drawer`)
**Source:** `stitch_screens/stitch_screens/diteur_de_salle_complexe_palais_des_f_tes/code.html`
**Target:** `src/features/halls/components/HallEditorDrawer.tsx`

## Structure
Strip outer Stitch sidebar/page. Mount in shared `<Drawer size="lg">` (Desktop End Slide-Over -> Mobile Bottom Sheet).
- Header badge toggle: `Active` / `Archivée` status button.
- Section 1 (`bg-muted border-border-subtle rounded-md p-md`): `Building` icon, bilingual names (`name`, `name_ar`), `capacity` (`Users`), 8-swatch color picker (`HALL_COLOR_SWATCHES`, `Palette`, `Check` bold inside selected ring), bilingual descriptions (`description`, `description_ar`).
- Section 2: Interactive 4×3 numeric TND matrix (`Sun`, `Moon`, `Sparkle` headers; integer millimes conversion on save).
- Section 3: 2-col amenities checklist with selected counter badge (`CheckSquare`) + inline custom amenity input (`+ Ajouter`).
- Footer: `Annuler` + `Enregistrer la Salle` (`Check`).
