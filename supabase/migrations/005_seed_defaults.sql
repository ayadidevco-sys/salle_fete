-- 005_seed_defaults.sql
-- Idempotent seed defaults: venue_settings, Tunisian bilingual amenities,
-- official recurring Gregorian Tunisian holidays, and default summer high season.
-- Halls are intentionally NOT seeded so each client starts with an empty hall list.

-- 1. Singleton Venue Settings
INSERT INTO public.venue_settings (
  id, name, name_ar, tagline, tagline_ar, address, address_ar, phone, email,
  matricule_fiscal, contract_terms_fr, contract_terms_ar, contract_prefix, receipt_prefix
) VALUES (
  1,
  'Complexe Palais des Fêtes',
  'مجمع قصر الأفراح',
  'Espaces de Réception, Mariages & Événements',
  'فضاءات استقبال وأعراس ومناسبات',
  'Route de Gammarth, Km 4 — La Marsa, Tunis',
  'طريق قمرت، كلم 4 — المرسى، تونس',
  '+216 71 000 000',
  'contact@palaisdesfetes.tn',
  '1234567/A/M/000',
  E'1. L''accès à la salle est autorisé 2h avant le début du créneau réservé.\n2. Le respect strict de la capacité maximale autorisée est obligatoire.\n3. Le solde intégral du contrat doit être réglé au plus tard 72h avant la date de l''événement.\n4. En cas d''annulation, l''acompte versé demeure acquis selon les modalités convenues entre les parties.',
  E'1. يُسمح بالدخول إلى القاعة قبل ساعتين من بداية الحصة المحجوزة.\n2. يجب الالتزام الصارم بطاقة الاستيعاب القصوى للقاعة.\n3. يتم خلاص كامل المبلغ المتبقي قبل 72 ساعة على الأقل من موعد الحفل.\n4. في صورة الإلغاء، يُعامل التسبيق المدفوع وفق الشروط المتفق عليها بين الطرفين.',
  'CTR',
  'REC'
)
ON CONFLICT (id) DO NOTHING;

-- 2. Standard Tunisian Bilingual Amenities
INSERT INTO public.amenities (name, name_ar, icon_key) VALUES
  ('Climatisation & Chauffage central', 'تكييف وتدفئة مركزية', 'snowflake'),
  ('Éclairage scénique & LED', 'إضاءة مسرحية و LED', 'lightbulb'),
  ('Sonorisation HD & Micros sans fil', 'نظام صوتي عالي الدقة وميكروفونات لاسلكية', 'speaker-high'),
  ('Scène & Piste lumineuse', 'مسرح وحلبة رقص مضيئة', 'sparkle'),
  ('Cuisine traiteur équipée', 'مطبخ مجهز للممونين', 'fork-knife'),
  ('Suite VIP des mariés', 'جناح خاص بالعرسان', 'crown'),
  ('Parking gardé & Sécurité', 'مأوى سيارات محروس وأمن', 'car'),
  ('Vidéoprojecteur & Écran LED', 'جهاز عرض وشاشة LED', 'projector-screen'),
  ('Tables, chaises & houssages de luxe', 'طاولات وكراسي وأغطية فاخرة', 'armchair'),
  ('Nettoyage avant & après fête', 'تنظيف قبل وبعد الحفل', 'broom')
ON CONFLICT (name) DO NOTHING;

-- 3. Default High Season Window (1 Juin -> 31 Août)
INSERT INTO public.seasons (name, name_ar, start_month, start_day, end_month, end_day, is_active)
SELECT 'Haute Saison Estivale', 'موسم الذروة الصيفي', 6, 1, 8, 31, true
WHERE NOT EXISTS (SELECT 1 FROM public.seasons WHERE name = 'Haute Saison Estivale');

-- 4. Official Recurring Gregorian Tunisian Public Holidays
INSERT INTO public.holidays (name, name_ar, holiday_date, month_day, is_recurring, calendar_type)
SELECT v.name, v.name_ar, NULL, v.month_day, true, 'GREGORIAN'
FROM (VALUES
  ('Nouvel An', 'رأس السنة الميلادية', '01-01'),
  ('Fête de la Révolution et de la Jeunesse', 'عيد الثورة والشباب', '12-17'),
  ('Fête de l''Indépendance', 'عيد الاستقلال', '03-20'),
  ('Journée des Martyrs', 'عيد الشهداء', '04-09'),
  ('Fête du Travail', 'عيد الشغل', '05-01'),
  ('Fête de la République', 'عيد الجمهورية', '07-25'),
  ('Fête de la Femme', 'عيد المرأة', '08-13'),
  ('Fête de l''Évacuation', 'عيد الجلاء', '10-15')
) AS v(name, name_ar, month_day)
WHERE NOT EXISTS (
  SELECT 1 FROM public.holidays h
  WHERE h.is_recurring = true AND h.month_day = v.month_day
);

