# Stitch Blueprint: Dépenses & Charges (`expenses`)
**Source:** `stitch_screens/stitch_screens/d_penses_charges_complexe_palais_des_f_tes/code.html`
**Target:** `src/features/expenses/ExpensesPage.tsx`

## Structure
- Top bar: title + Period `Select` (`pe-9`) + `Exporter CSV` + `+ Ajouter une Dépense`.
- 4 KPI cards: Obsidian Stone total expenses hero card (`bg-primary text-on-primary`), Personnel & Sécurité (`UsersThree`), Nettoyage & Maintenance (`Broom`), Électricité/Eau & Autres (`Lightning`).
- Filter strip: search input, category `Select`, hall `Select`.
- Table: Date, Catégorie badge, Libellé/Notes + signed-URL attachment button (`Paperclip`), Salle / Contrat lié, Montant (`MoneyAmount`), Edit/Delete (`ConfirmDialog`).
