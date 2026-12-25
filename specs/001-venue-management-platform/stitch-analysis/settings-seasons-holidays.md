# Stitch Blueprint: Haute Saison & Jours Fériés TN (`settings-seasons-holidays`)
**Source:** `stitch_screens/stitch_screens/haute_saison_jours_f_ri_s_tn_complexe_palais_des_f_tes/code.html`
**Target:** `src/features/settings/components/SeasonsHolidaysTab.tsx`

## Structure
- Split 5/7 grid:
  - Left 5 cols: Seasonal window cards (active toggle, edit, delete) + inline Add/Edit Season form (`name`, `name_ar`, `start_month`/`start_day`, `end_month`/`end_day`, `is_active`).
  - Right 7 cols: Tunisian Holidays table (`GREGORIAN` / `HIJRI` badges, recurring/one-off date, edit/delete) + inline Add Holiday form + `Charger calendrier officiel TN` button (`ArrowCounterClockwise`).
