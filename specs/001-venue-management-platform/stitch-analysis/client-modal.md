# Stitch Screen Blueprint: Nouveau / Modifier Client Modale (`client-modal`)

**Source HTML:** `stitch_screens/stitch_screens/nouveau_client_modale_complexe_palais_des_f_tes/code.html`
**Screenshot:** `stitch_screens/stitch_screens/nouveau_client_modale_complexe_palais_des_f_tes/screen.png`
**Feature ID:** `001-venue-management-platform`
**Target Component:** `src/features/clients/components/ClientFormModal.tsx`

---

## 1. Full DOM Hierarchy (Priority 1)

Strip Stitch dimmed background page and demo `Création / Édition` mode switcher. Mount inside shared `<Modal size="md">` (Desktop Centered Dialog `max-w-xl` -> Mobile Bottom Sheet).

```
<Modal open size="md" title={isEdit ? editTitle : createTitle} subtitle={subtitle} footer={Cancel + Save}>
  <form id="client-form">
    ├── Nom & Prénom * (full-width text)
    ├── 2-col: Téléphone Principal * (tel dir="ltr", Phone icon) + Téléphone Secondaire (tel dir="ltr", Phone icon)
    ├── 2-col: N° CIN 8 chiffres (text dir="ltr" inputMode="numeric", IdentificationCard) + Email (email dir="ltr", EnvelopeSimple)
    ├── Adresse (full-width text, MapPin icon)
    └── Notes internes (textarea, 3 rows)
  </form>
</Modal>
```

---

## 2. Validation & Data Constraints (`data-model.md`)
- `full_name`: required, min 2 chars
- `phone`: required, trimmed min 6 chars
- `secondary_phone`: optional
- `cin`: optional; when non-empty, exact 8 ASCII digits (`/^\d{8}$/`)
- `email`: optional; when non-empty, valid email
- `address`, `notes`: optional
- `created_by`: `user.uid` (Firebase Auth UID) on insert
