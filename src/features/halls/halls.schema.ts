import { z } from 'zod';
import { HALL_COLOR_SWATCHES, type RateTier, type TimeSlot } from '@/types/database';

export const RATE_TIERS: RateTier[] = ['NORMAL', 'WEEKEND', 'HIGH_SEASON', 'HOLIDAY'];
export const TIME_SLOTS: TimeSlot[] = ['DAY', 'NIGHT', 'FULL_DAY'];

export type RateMatrixKey = `${RateTier}_${TimeSlot}`;

export function makeRateKey(tier: RateTier, slot: TimeSlot): RateMatrixKey {
  return `${tier}_${slot}`;
}

export const defaultHallColorHex: string = HALL_COLOR_SWATCHES[0].hex;

export const hallFormSchema = z.object({
  name: z.string().trim().min(1, 'halls:validation.nameRequired'),
  name_ar: z.string().trim(),
  capacity: z.coerce.number().int().min(1, 'halls:validation.capacityPositive'),
  color_hex: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  description: z.string().trim(),
  description_ar: z.string().trim(),
  is_active: z.boolean(),
});

export type HallFormValues = z.infer<typeof hallFormSchema>;
