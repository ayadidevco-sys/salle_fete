import type { BookingStatus, TimeSlot } from '@/types/database';

/**
 * Pure mirror of PostgreSQL trigger `prevent_booking_overlap()`.
 * - FULL_DAY conflicts with DAY, NIGHT, and FULL_DAY.
 * - DAY conflicts with DAY and FULL_DAY.
 * - NIGHT conflicts with NIGHT and FULL_DAY.
 */
export function doSlotsOverlap(slotA: TimeSlot, slotB: TimeSlot): boolean {
  return slotA === 'FULL_DAY' || slotB === 'FULL_DAY' || slotA === slotB;
}

export interface SlotCheckBooking {
  id: string;
  hall_id: string;
  event_date: string;
  time_slot: TimeSlot;
  status: BookingStatus;
}

export function findSlotConflict<T extends SlotCheckBooking>(
  existingBookings: T[],
  candidate: {
    hallId: string;
    eventDate: string;
    timeSlot: TimeSlot;
    excludeBookingId?: string;
  }
): T | undefined {
  return existingBookings.find(
    (b) =>
      b.status !== 'CANCELLED' &&
      b.id !== candidate.excludeBookingId &&
      b.hall_id === candidate.hallId &&
      b.event_date === candidate.eventDate &&
      doSlotsOverlap(b.time_slot, candidate.timeSlot)
  );
}
