import { z } from 'zod';
import { parseTndInputToMillimes } from '@/utils/currency';

export const TUNISIAN_BANKS = [
  'BIAT',
  'STB',
  'Amen Bank',
  'Attijari Bank',
  'BNA',
  'UIB',
  'BH Bank',
  'BT',
  'Banque Zitouna',
  'Wifak Bank',
  'UBCI',
  'ATB',
  'Poste Tunisienne',
] as const;

export const paymentTxTypeSchema = z.enum(['PAYMENT', 'REFUND']);
export const paymentMethodSchema = z.enum(['CASH', 'CHECK', 'TRANSFER', 'CARD']);
export const checkStatusSchema = z.enum(['PENDING', 'CLEARED', 'BOUNCED']);

export const paymentFormSchema = z
  .object({
    booking_id: z.string().min(1, 'payments:validation.contractRequired'),
    tx_type: paymentTxTypeSchema,
    amount_tnd: z
      .string()
      .min(1, 'payments:validation.amountPositive')
      .refine((v) => parseTndInputToMillimes(v) > 0, {
        message: 'payments:validation.amountPositive',
      }),
    method: paymentMethodSchema,
    payment_date: z.string().min(1, 'payments:validation.dateRequired'),
    check_number: z.string(),
    bank_name: z.string(),
    check_due_date: z.string(),
    check_status: checkStatusSchema,
    notes: z.string().max(500),
  })
  .superRefine((data, ctx) => {
    if (data.method === 'CHECK') {
      if (!data.check_number.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['check_number'],
          message: 'payments:validation.checkNumberRequired',
        });
      }
      if (!data.bank_name.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['bank_name'],
          message: 'payments:validation.bankRequired',
        });
      }
      if (!data.check_due_date.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['check_due_date'],
          message: 'payments:validation.dueDateRequired',
        });
      }
    }
  });

export type PaymentFormValues = z.infer<typeof paymentFormSchema>;
