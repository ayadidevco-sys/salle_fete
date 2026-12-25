# Stitch Blueprint: Équipe & Rôles (`settings-team`)
**Source:** `stitch_screens/stitch_screens/quipe_r_les_complexe_palais_des_f_tes/code.html`
**Target:** `src/features/settings/components/StaffRolesTab.tsx`

## Structure
- Security info banner (`ShieldCheck` + `LockSimple` `RLS Actif`, notes Firebase CLI `scripts/create-staff.ts` provisioning).
- Staff table (`UsersThree`): avatar initials, name, email (`BiDiText`), role selector (`admin` / `reception` / `accountant`), preferred_lang badge, active switch (self-deactivation guarded).
- RBAC Permissions Matrix card (`admin` vs `reception` vs `accountant` with `Check` / `Minus`).
