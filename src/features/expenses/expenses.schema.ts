import { z } from 'zod';
import { parseTndInputToMillimes } from '@/utils/currency';
import type { ExpenseCategory } from '@/types/database';

export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'STAFF',
  'SECURITY',
  'CLEANING',
  'UTILITIES',
  'MAINTENANCE',
  'CATERING',
  'DECOR',
  'OTHER',
];

export const MAX_RECEIPT_BYTES = 5 * 1024 * 1024;
export const MAX_RAW_IMAGE_BYTES = 20 * 1024 * 1024;
export const ALLOWED_RECEIPT_TYPES = [
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
] as const;

export const expenseFormSchema = z.object({
  category: z.enum([
    'STAFF',
    'SECURITY',
    'CLEANING',
    'UTILITIES',
    'MAINTENANCE',
    'CATERING',
    'DECOR',
    'OTHER',
  ]),
  label: z.string().trim().min(1, 'expenses:validation.labelRequired'),
  amount_tnd: z
    .string()
    .min(1, 'expenses:validation.amountPositive')
    .refine((v) => parseTndInputToMillimes(v) > 0, {
      message: 'expenses:validation.amountPositive',
    }),
  payment_method: z.enum(['CASH', 'CHECK', 'TRANSFER', 'CARD']),
  expense_date: z.string().min(1, 'expenses:validation.dateRequired'),
  hall_id: z.string(),
  booking_id: z.string(),
  notes: z.string().max(1000),
});

export type ExpenseFormValues = z.infer<typeof expenseFormSchema>;
