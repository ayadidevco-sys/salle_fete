# Stitch Screen Analysis: Staff Login (`connexion_dar_el_f_te`)

**Source HTML:** `stitch_screens/stitch_screens/connexion_dar_el_f_te/code.html`
**Screenshot:** `stitch_screens/stitch_screens/connexion_dar_el_f_te/screen.png`
**Feature:** `001-venue-management-platform`
**Role Scope:** `PUBLIC (Unauthenticated Staff Entry — Email/Password ONLY)`
**Target Files:** `src/features/auth/LoginPage.tsx`, `src/features/auth/AuthContext.tsx`, `src/app/AuthGate.tsx`

---

## 1. Full DOM Hierarchy (Priority 1)

```text
div.min-h-screen.flex.flex-col.lg:flex-row
├── aside (45% width on lg+, bg-sidebar #1C1917, relative overflow-hidden flex flex-col justify-between p-lg lg:p-xl min-h-[300px] lg:min-h-screen shrink-0)
│   ├── img (src="/images/image_1.png", absolute inset-0 object-cover opacity-35)
│   ├── div (warm charcoal vignette: bg-gradient-to-t from-sidebar via-sidebar/75 to-sidebar/85, aria-hidden)
│   ├── div (subtle architectural gold frame: absolute inset-6 border border-accent-gold/30 rounded-md, aria-hidden)
│   ├── Top Brand Mark (relative z-10 p-sm flex items-center gap-md)
│   │   ├── Emblem Box (w-11 h-11 rounded-sm border border-accent-gold/60 bg-sidebar/80)
│   │   │   └── img (src="@/assets/icons/ic_custom_03_509639bc.svg", w-6 h-6, aria-hidden)
│   │   └── span (font-display-bilingual text-[22px] text-on-sidebar tracking-wide) -> "Dar El Fête"
│   ├── Editorial Headline Block (relative z-10 p-sm my-auto py-lg flex flex-col gap-md max-w-md)
│   │   ├── div (w-12 h-0.5 bg-accent-gold, aria-hidden)
│   │   ├── h1 (font-display-bilingual text-[36px] text-on-sidebar leading-tight) -> "Dar El Fête"
│   │   └── p (text-sm text-border-default leading-relaxed) -> subtitle
│   └── Quiet Footer (relative z-10 p-sm border-t border-text-secondary/60 pt-md flex items-center gap-sm)
│       ├── ShieldCheck (16px, text-accent-gold-border, aria-hidden)
│       └── p (text-xs text-border-default) -> "Accès réservé à l'équipe autorisée"
└── main (55% width on lg+, bg-canvas #FAFAF9, flex flex-col justify-between p-lg lg:p-xl lg:min-h-screen)
    ├── header (flex items-center justify-end)
    │   └── Language Switcher Group (Globe 16px + segmented pill FR | العربية)
    ├── section (my-auto py-lg flex items-center justify-center)
    │   └── Card (w-full max-w-[420px] bg-surface border border-border-default rounded-md p-xl shadow-[0_1px_2px_rgba(12,10,9,0.04)] flex flex-col gap-lg)
    │       ├── Header Block (h2 headline-lg "Connexion Espace Gestion" + p body-md text-muted)
    │       ├── Form (flex flex-col gap-md, Zod validated)
    │       │   ├── Conditional Error Banner (inline danger-soft alert for invalid credentials / missing claim / inactive staff)
    │       │   ├── Email Input (EnvelopeSimple 16px, dir="ltr", autoComplete="email")
    │       │   ├── Password Input (LockSimple 16px, Eye/EyeSlash toggle button min 40x40, autoComplete="current-password")
    │       │   ├── Row (justify-between: Checkbox "Rester connecté" + button "Mot de passe oublié ?")
    │       │   └── Primary Submit Button (full width, min-h-11, bg-accent-gold, text "Se connecter" + ArrowRight rtl:scale-x-[-1])
    │       └── Security Footer (pt-md border-t border-border-subtle flex items-start gap-sm: Lock 16px + note)
    └── footer (text-center text-xs text-text-muted)
```

---

## 2. Conditional States Required
- **Default Login Form:** Email + Password + Remember Me + Forgot Password + Submit
- **Forgot Password Mode:** Inline reset-email flow calling Firebase `sendPasswordResetEmail` with success confirmation banner
- **Error States:** Invalid credentials, Firebase not configured warning (`.env.local` setup notice), missing `role: 'authenticated'` claim, deactivated `staff_profiles` row
- **Loading State:** Submit button spinner (`ArrowsClockwise` spin, `disabled`) while authenticating & refreshing JWT
- **Already Authenticated:** Redirect to `?redirect=` target or `/dashboard`

---

## 3. Colors & Token Mapping
| Stitch Class | Hex | Design Token | Status |
|---|---|---|---|
| `bg-sidebar` | `#1C1917` | `sidebar` | ✅ Exact |
| `bg-canvas` | `#FAFAF9` | `canvas` | ✅ Exact |
| `bg-surface` | `#FFFFFF` | `surface` | ✅ Exact |
| `border-border-default` | `#D6D3D1` | `border-default` | ✅ Exact |
| `border-border-subtle` | `#E7E5E4` | `border-subtle` | ✅ Exact |
| `bg-accent-gold` / `hover:bg-accent-gold-hover` | `#A16207` / `#854D0E` | `accent-gold` | ✅ Exact |
| `text-text-primary` / `secondary` / `muted` | `#0C0A09` / `#44403C` / `#57534E` | text tokens | ✅ Exact |

---

## 4. Typography, BiDi & RTL Logical Classes
- Stitch `code.html` already uses logical utilities (`start-md`, `end-xs`, `ps-10`, `pe-10`, `text-start`, `rtl:scale-x-[-1]`).
- Email input keeps `dir="ltr"` and `text-start` so emails never scramble in Arabic RTL.
- Arabic headings switch to `Amiri` (`font-display-bilingual`) and body to `IBM Plex Sans Arabic`.

---

## 5. Extracted Icons & Brand Assets
| Asset | Source | React Usage |
|---|---|---|
| Dar El Fête Arch Emblem | `src/assets/icons/ic_custom_03_509639bc.svg` | `<img src={brandEmblem} alt="" aria-hidden="true" />` |
| Login Venue Photo | `public/images/image_1.png` | `<img src="/images/image_1.png" ... />` |
| `ShieldCheck`, `Globe`, `EnvelopeSimple`, `LockSimple`, `Lock`, `Eye`, `EyeSlash`, `ArrowRight` | `@phosphor-icons/react` (matching `icons_manifest.json` / Stitch `code.html` JS toggle) | `weight="regular"`, `size={16}` |

---

## 6. Spec-Kit Tasks (Synced with `tasks.md`)
- [X] T020 Analyze `connexion_dar_el_f_te/code.html`
- [X] T021 Create `fr/auth.json` and `ar/auth.json`
- [X] T022 Implement `scripts/create-staff.ts`
- [X] T023 Implement `AuthContext.tsx` & `AuthGate.tsx`
- [X] T024 Implement `LoginPage.tsx`
- [X] T025 Implement `Router.tsx`, `AppShell.tsx`, `App.tsx`
- [X] T026 Run `/verify-implementation` on `LoginPage.tsx` (PASS after replacing `accent-[#A16207]` with `accent-accent-gold`)
