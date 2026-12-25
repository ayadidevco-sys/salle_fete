# Stitch Blueprint: Salles & Grille Tarifaire (`halls`)
**Source:** `stitch_screens/stitch_screens/salles_grille_tarifaire_complexe_palais_des_f_tes/code.html`
**Target:** `src/features/halls/HallsPage.tsx`, `src/features/halls/components/HallCard.tsx`

## Structure
- Page header bar: `h1` title + `Afficher archivées` checkbox toggle + `+ Ajouter une Salle` primary button (Admin only).
- 2-column responsive grid (`grid-cols-1 lg:grid-cols-2 gap-lg items-stretch`).
- Each `HallCard`:
  - 4px top color strip (`style={{ backgroundColor: hall.color_hex }}`)
  - Header: localized name + secondary language name + `Active`/`Archivée` Badge + capacity pill (`Users`) + Edit (`PencilSimple`) & Archive (`Archive`) buttons (Admin only)
  - Compact 4×3 tabular TND rate table (`NORMAL`, `WEEKEND`, `HIGH_SEASON`, `HOLIDAY` × `DAY`, `NIGHT`, `FULL_DAY`) via `<MoneyAmount compact />`
  - Up to 5 amenity chips + `+N autres` gold chip when > 5.
