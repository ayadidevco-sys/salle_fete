# UI Route, Overlay, i18n & Pricing Engine Contracts

**Feature:** `specs/001-venue-management-platform`

---

## 1. Route & Single-Page Overlay URL Contract

All operational create/edit/inspect overlays stay on their parent page and sync via URL search parameters so browser Back/Refresh works cleanly without losing table filters:

| Route | View | In-Page Overlays (Desktop -> Mobile) | URL Query Sync | Stitch Reference (`stitch_screens/stitch_screens/`) |
|---|---|---|---|---|
| `/login` | Staff Sign-In | — | `?redirect=/...` | `connexion_dar_el_f_te/` |
| `/dashboard` | Executive Dashboard | — | `?month=YYYY-MM` | `tableau_de_bord_complexe_palais_des_f_tes/` + root AR `code.html` |
| `/calendar` | Multi-Hall Calendar | Day Inspector panel (`+ Réserver` opens `/bookings?action=new&date=...&hall=...`) | `?view=month\|timeline&month=YYYY-MM&date=YYYY-MM-DD` | `planning_des_salles_complexe_palais_des_f_tes/` |
| `/bookings` | Contracts Directory | **Create/Edit Modal** (Wide Centered -> Bottom Sheet)<br>**Detail & A4 Drawer** (End Slide-Over -> Bottom Sheet) | `?action=new`<br>`?edit=<id>`<br>`?contract=<id>` | `r_servations_contrats_.../`<br>`nouveau_contrat_.../`<br>`d_tail_contrat_ctr_2026_014_.../` |
| `/clients` | Clients CRM | **Client Profile Panel** (inline split)<br>**Add/Edit Client Modal** (Centered -> Bottom Sheet) | `?client=<id>`<br>`?action=new` | `clients_contacts_.../`<br>`nouveau_client_modale_.../` |
| `/payments` | Cashbook & Cheques | **Record Payment/Refund Modal**<br>**Cash Receipt Print Modal** | `?tab=ledger\|cheques\|refunds`<br>`?action=new`<br>`?receipt=<id>` | `comptabilit_caisse_ch_ques_.../`<br>`modales_versement_re_u_officiel_.../` |
| `/expenses` | Expenses Tracker | **Add/Edit Expense Modal** (Centered -> Bottom Sheet) | `?action=new`<br>`?edit=<id>` | `d_penses_charges_.../`<br>`ajouter_une_d_pense_modale_.../` |
| `/halls` | Halls & Rate Cards | **Hall Editor Drawer** (End Slide-Over -> Bottom Sheet) | `?action=new`<br>`?edit=<id>` | `salles_grille_tarifaire_.../`<br>`diteur_de_salle_.../` |
| `/settings` | Administration | Tabs: `venue` / `seasons` / `staff` | `?tab=venue\|seasons\|staff` | `param_tres_administration_.../`<br>`haute_saison_jours_f_ri_s_tn_.../`<br>`quipe_r_les_.../` |

---

## 2. Pure Pricing Engine Contract (`src/utils/pricing.ts`)

```ts
export type RateTier = 'NORMAL' | 'WEEKEND' | 'HIGH_SEASON' | 'HOLIDAY';
export type TimeSlot = 'DAY' | 'NIGHT' | 'FULL_DAY';

export interface PriceCalculationInput {
  rateCards: Array<{ tier: RateTier; timeSlot: TimeSlot; priceMillimes: number }>;
  eventDate: string; // YYYY-MM-DD
  timeSlot: TimeSlot;
  seasons: Array<{
    name: string;
    nameAr?: string | null;
    startMonth: number;
    startDay: number;
    endMonth: number;
    endDay: number;
    isActive: boolean;
  }>;
  holidays: Array<{
    name: string;
    nameAr?: string | null;
    holidayDate?: string | null; // YYYY-MM-DD
    monthDay?: string | null;    // MM-DD
    isRecurring: boolean;
  }>;
}

export interface PriceCalculationResult {
  appliedTier: RateTier;
  basePriceMillimes: number;
  isHoliday: boolean;
  isHighSeason: boolean;
  isWeekend: boolean;
  matchedHolidayName?: { fr: string; ar?: string | null };
  matchedSeasonName?: { fr: string; ar?: string | null };
  dayOfWeek: number; // 0 = Sun .. 6 = Sat
}
```

**Priority & Boundary Guarantees:**
1. Priority order: `HOLIDAY > HIGH_SEASON > WEEKEND (Fri=5 | Sat=6) > NORMAL`.
2. Single-month season (`startMonth === endMonth`): matches ONLY when `month === startMonth && day >= startDay && day <= endDay`.
3. Cross-year season (`startMonth > endMonth`): matches `(month > startMonth || (month === startMonth && day >= startDay)) || (month < endMonth || (month === endMonth && day <= endDay))`.
4. Explicit lookup: reads `(appliedTier, timeSlot)` directly from `rateCards` (including `FULL_DAY`, zero hidden `0.85` multipliers).

---

## 3. Currency Formatting Contract (`src/utils/currency.ts`)

- `tndToMillimes(dinarAmount: number): number` -> `Math.round(dinarAmount * 1000)`
- `millimesToTnd(millimes: number): number` -> `millimes / 1000`
- `formatMillimes(millimes: number, lang: 'fr' | 'ar', options?: { compact?: boolean }): string`:
  - Uses `Intl.NumberFormat(lang === 'ar' ? 'ar-TN-u-nu-latn' : 'fr-TN', { minimumFractionDigits: compact ? 0 : 3, maximumFractionDigits: compact ? 0 : 3 })`
  - Appends `' TND'` (`fr`) or `' د.ت'` (`ar`).

---

## 4. i18n Namespace Contract (`src/i18n/locales/{fr,ar}/`)

11 strictly paired JSON files in both `fr/` and `ar/`:
`common.json`, `auth.json`, `dashboard.json`, `calendar.json`, `bookings.json`, `clients.json`, `payments.json`, `expenses.json`, `halls.json`, `settings.json`, `print.json`.

- Every key present in `fr/*.json` MUST exist in `ar/*.json` (verified via automated key-parity Vitest check).
- Switching language immediately updates `document.documentElement.lang`, `document.documentElement.dir`, `localStorage`, and (when signed in) `staff_profiles.preferred_lang`.
