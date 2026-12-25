# Stitch Blueprint: Ajouter une Dépense Modale (`expense-modal`)
**Source:** `stitch_screens/stitch_screens/ajouter_une_d_pense_modale_complexe_palais_des_f_tes/code.html`
**Target:** `src/features/expenses/components/ExpenseFormModal.tsx`

## Structure
Mount inside shared `<Modal size="md">` (Desktop Centered Dialog -> Mobile Bottom Sheet).
- Category pills (`STAFF`, `SECURITY`, `CLEANING`, `UTILITIES`, `MAINTENANCE`, `CATERING`, `DECOR`, `OTHER`).
- 2-col: Amount (TND -> integer millimes) + Date.
- Libellé / Fournisseur input.
- Imputation box (`bg-muted`): optional Hall select + optional linked Contract select.
- Payment method pills (`CASH`, `CHECK`, `TRANSFER`, `CARD`).
- Private invoice upload input (PDF/JPG/PNG/WEBP, max 5 MB -> private `expense-receipts` Supabase Storage bucket).
- Optional notes textarea.
