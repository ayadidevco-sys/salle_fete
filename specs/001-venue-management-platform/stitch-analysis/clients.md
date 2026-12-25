# Stitch Screen Blueprint: Clients & Contacts CRM (`clients`)

**Source HTML:** `stitch_screens/stitch_screens/clients_contacts_complexe_palais_des_f_tes/code.html`
**Screenshot:** `stitch_screens/stitch_screens/clients_contacts_complexe_palais_des_f_tes/screen.png`
**Feature ID:** `001-venue-management-platform`
**Target Route:** `/clients` (`src/features/clients/ClientsPage.tsx`)

---

## 1. Full DOM Hierarchy (Priority 1)

Strip Stitch `<aside>` sidebar and `<header>` language switcher (provided by `AppShell.tsx`).

```
<div className="flex flex-col gap-lg">
  ├── Page Header Strip
  │   ├── Left: h1 (headline-lg) + count pill (tabular-nums)
  │   └── Right: Search input (MagnifyingGlass at start-3, ps-9) + Unpaid-only filter chip (Funnel) + Button primary (+ Nouveau Client)
  │
  └── Master-Detail Grid (grid grid-cols-1 lg:grid-cols-12 gap-lg items-start)
      ├── Left 8 cols (ClientsTable — bg-surface border rounded-md overflow-hidden)
      │   └── cols: Client (avatar + name + email), Téléphones (+216 primary/secondary), CIN (mono chip), Fêtes (count), Facturé (MoneyAmount), Reste Dû (MoneyAmount)
      └── Right 4 cols (ClientProfilePanel — bg-surface border rounded-md p-lg)
          ├── Header: Avatar (bg-primary text-on-primary) + Name + Computed Tag Badge + Edit Button (PencilSimple)
          ├── 3 Mini KPI Tiles: Contrats | Facturé | Reste Dû
          ├── Structured Details: N° CIN, Tél. principal, Tél. secondaire, Email, Adresse, Notes internes (bg-canvas box)
          ├── Chronological Booking History Cards (link to /bookings?contract=<id>)
          └── Full-width CTA Link: /bookings?action=new&client=<id>
</div>
```

Overlays mounted in-page on `/clients`:
- `ClientFormModal` (`?action=new` or `?edit=<id>`)

---

## 2. Design Tokens & Icons
- Selected row highlight: `bg-accent-gold-soft`
- Avatar: active `bg-accent-gold text-on-accent-gold`, default `bg-muted text-text-primary border-border-default`, panel `bg-primary text-on-primary`
- Computed badges: loyal (`>= 2` non-cancelled events) -> `gold`; unpaid balance -> `warning`; new -> `neutral`
- Icons (`@phosphor-icons/react`): `MagnifyingGlass`, `Funnel`, `Plus`, `PencilSimple`, `UserPlus`, `Phone`, `IdentificationCard`, `EnvelopeSimple`, `MapPin`, `Check`.
- Zero hand-drawn SVGs, zero emojis, zero physical CSS directional classes.
