import { z } from 'zod';

export const clientFormSchema = z.object({
  full_name: z.string().trim().min(2, 'clients:validation.nameRequired'),
  phone: z.string().trim().min(6, 'clients:validation.phoneRequired'),
  secondary_phone: z.string().trim(),
  cin: z
    .string()
    .trim()
    .refine((v) => v === '' || /^\d{8}$/.test(v), {
      message: 'clients:validation.cinDigits',
    }),
  email: z
    .string()
    .trim()
    .max(254, 'clients:validation.emailInvalid')
    .refine((v) => v === '' || /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(v), {
      message: 'clients:validation.emailInvalid',
    }),
  address: z.string().trim(),
  notes: z.string().trim().max(1000),
});

export type ClientFormValues = z.infer<typeof clientFormSchema>;
