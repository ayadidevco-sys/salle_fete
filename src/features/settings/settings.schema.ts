import { z } from 'zod';

export const venueSettingsSchema = z.object({
  name: z.string().trim().min(1),
  name_ar: z.string().trim(),
  tagline: z.string().trim(),
  tagline_ar: z.string().trim(),
  address: z.string().trim().min(1),
  address_ar: z.string().trim(),
  phone: z.string().trim().min(1),
  email: z.string().trim(),
  matricule_fiscal: z.string().trim(),
  contract_prefix: z.string().trim().min(1),
  receipt_prefix: z.string().trim().min(1),
  contract_terms_fr: z.string().trim(),
  contract_terms_ar: z.string().trim(),
});

export type VenueSettingsFormValues = z.infer<typeof venueSettingsSchema>;

export const seasonSchema = z.object({
  name: z.string().trim().min(1),
  name_ar: z.string().trim(),
  start_month: z.coerce.number().int().min(1).max(12),
  start_day: z.coerce.number().int().min(1).max(31),
  end_month: z.coerce.number().int().min(1).max(12),
  end_day: z.coerce.number().int().min(1).max(31),
  is_active: z.boolean(),
});

export type SeasonFormValues = z.infer<typeof seasonSchema>;

export const holidaySchema = z.object({
  name: z.string().trim().min(1),
  name_ar: z.string().trim(),
  date: z.string().min(1),
  calendar_type: z.enum(['GREGORIAN', 'HIJRI']),
  is_recurring: z.boolean(),
});

export type HolidayFormValues = z.infer<typeof holidaySchema>;

export const OFFICIAL_TN_HOLIDAYS = [
  { name: 'Nouvel An', name_ar: 'رأس السنة الميلادية', month_day: '01-01', calendar_type: 'GREGORIAN' as const, is_recurring: true },
  { name: 'Fête de la Révolution et de la Jeunesse', name_ar: 'عيد الثورة والشباب', month_day: '12-17', calendar_type: 'GREGORIAN' as const, is_recurring: true },
  { name: "Fête de l'Indépendance", name_ar: 'عيد الاستقلال', month_day: '03-20', calendar_type: 'GREGORIAN' as const, is_recurring: true },
  { name: 'Journée des Martyrs', name_ar: 'عيد الشهداء', month_day: '04-09', calendar_type: 'GREGORIAN' as const, is_recurring: true },
  { name: 'Fête du Travail', name_ar: 'عيد الشغل', month_day: '05-01', calendar_type: 'GREGORIAN' as const, is_recurring: true },
  { name: 'Fête de la République', name_ar: 'عيد الجمهورية', month_day: '07-25', calendar_type: 'GREGORIAN' as const, is_recurring: true },
  { name: 'Fête de la Femme', name_ar: 'عيد المرأة', month_day: '08-13', calendar_type: 'GREGORIAN' as const, is_recurring: true },
  { name: "Fête de l'Évacuation", name_ar: 'عيد الجلاء', month_day: '10-15', calendar_type: 'GREGORIAN' as const, is_recurring: true },
] as const;
