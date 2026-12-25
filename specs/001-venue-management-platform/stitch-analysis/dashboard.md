# Stitch Blueprint: Tableau de bord Exécutif (`dashboard`)
**Source:** `stitch_screens/stitch_screens/tableau_de_bord_complexe_palais_des_f_tes/code.html` (+ Arabic RTL root `code.html`)
**Target:** `src/features/dashboard/DashboardPage.tsx`, `src/features/dashboard/useDashboardMetrics.ts`

## Structure
- Top bar: title + live Month Selector (`Select`, defaults to real current month) + `+ Nouveau Contrat` CTA.
- 4 Equal KPI cards: Contract Revenue (`Coins`), Collected Cash/Deposits (`HandCoins` + progress bar), Remaining Balance Due (`HourglassMedium`), Slot-Accurate Occupancy Rate (`CalendarCheck`).
- Analytics Row (8/4 grid):
  - Left 8 cols: `recharts` grouped `BarChart` (6-month Revenue vs Collected vs Expenses).
  - Right 4 cols: `recharts` Donut `PieChart` (Hall distribution using distinct `hall.color_hex` + tabular legend).
- Operations Row (8/4 grid):
  - Left 8 cols: Upcoming Events table (linking to `/bookings?contract=<id>`).
  - Right 4 cols: Treasury Alerts (7-day maturing pending cheques, bounced cheques, unpaid bookings approaching event date).
- Arabic BiDi note: ALWAYS render currency with `<MoneyAmount />` so `د.ت` never flips or splits digits.
