import { z } from 'zod';

export const bookingExtraInputSchema = z.object({
  label: z.string().trim().min(1),
  quantity: z.number().int().min(1),
  unitPriceTnd: z.number().min(0),
});

export const quickClientSchema = z.object({
  full_name: z.string().trim().min(1),
  phone: z.string().trim().min(6),
  secondary_phone: z.string().trim().optional(),
  email: z.string().trim().email().optional().or(z.literal('')),
  cin: z
    .string()
    .trim()
    .regex(/^[0-9]{8}$/)
    .optional()
    .or(z.literal('')),
});

export const bookingFormSchema = z
  .object({
    clientMode: z.enum(['existing', 'new']),
    client_id: z.string().optional(),
    newClient: quickClientSchema.optional(),
    hall_id: z.string().min(1),
    event_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    time_slot: z.enum(['DAY', 'NIGHT', 'FULL_DAY']),
    event_type: z.enum([
      'WEDDING',
      'OUTIA',
      'ENGAGEMENT',
      'BIRTHDAY',
      'SEMINAR',
      'GALA',
      'OTHER',
    ]),
    guest_count: z.number().int().min(1),
    discountTnd: z.number().min(0),
    discount_reason: z.string().trim().optional(),
    notes: z.string().trim().optional(),
    extras: z.array(bookingExtraInputSchema),
    // Initial deposit (only used on creation)
    depositTnd: z
      .number()
      .min(0)
      .refine((v) => v === 0 || v >= 0.001, { message: 'depositMinMillime' }),
    paymentMethod: z.enum(['CASH', 'CHECK', 'TRANSFER', 'CARD']),
    check_number: z.string().trim().optional(),
    bank_name: z.string().trim().optional(),
    check_due_date: z
      .string()
      .trim()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional()
      .or(z.literal('')),
  })
  .superRefine((data, ctx) => {
    if (data.clientMode === 'existing' && !data.client_id) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['client_id'],
        message: 'clientRequired',
      });
    }
    if (data.clientMode === 'new') {
      if (!data.newClient?.full_name) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['newClient', 'full_name'],
          message: 'fullNameRequired',
        });
      }
      if (!data.newClient?.phone) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['newClient', 'phone'],
          message: 'phoneRequired',
        });
      }
    }
    if (data.depositTnd >= 0.001 && data.paymentMethod === 'CHECK') {
      if (!data.check_number || !data.bank_name) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['check_number'],
          message: 'checkFieldsRequired',
        });
      }
    }
  });

export type BookingFormValues = z.infer<typeof bookingFormSchema>;
export type BookingExtraInput = z.infer<typeof bookingExtraInputSchema>;
