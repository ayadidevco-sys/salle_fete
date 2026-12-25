import { describe, expect, it } from 'vitest';
import { doSlotsOverlap, findSlotConflict, type SlotCheckBooking } from './slots';

describe('slots overlap logic', () => {
  it('enforces FULL_DAY conflicts with DAY, NIGHT, and FULL_DAY', () => {
    expect(doSlotsOverlap('FULL_DAY', 'DAY')).toBe(true);
    expect(doSlotsOverlap('FULL_DAY', 'NIGHT')).toBe(true);
    expect(doSlotsOverlap('FULL_DAY', 'FULL_DAY')).toBe(true);
    expect(doSlotsOverlap('DAY', 'FULL_DAY')).toBe(true);
    expect(doSlotsOverlap('NIGHT', 'FULL_DAY')).toBe(true);
  });

  it('allows DAY and NIGHT on the same hall and date', () => {
    expect(doSlotsOverlap('DAY', 'NIGHT')).toBe(false);
    expect(doSlotsOverlap('NIGHT', 'DAY')).toBe(false);
  });

  it('ignores CANCELLED bookings and the edited booking itself', () => {
    const bookings: SlotCheckBooking[] = [
      { id: 'b1', hall_id: 'h1', event_date: '2026-08-15', time_slot: 'FULL_DAY', status: 'CANCELLED' },
      { id: 'b2', hall_id: 'h1', event_date: '2026-08-15', time_slot: 'DAY', status: 'CONFIRMED' },
    ];

    // NIGHT is free alongside DAY
    expect(
      findSlotConflict(bookings, { hallId: 'h1', eventDate: '2026-08-15', timeSlot: 'NIGHT' })
    ).toBeUndefined();

    // FULL_DAY conflicts with active DAY
    expect(
      findSlotConflict(bookings, { hallId: 'h1', eventDate: '2026-08-15', timeSlot: 'FULL_DAY' })?.id
    ).toBe('b2');

    // Editing b2 itself does not self-conflict
    expect(
      findSlotConflict(bookings, {
        hallId: 'h1',
        eventDate: '2026-08-15',
        timeSlot: 'DAY',
        excludeBookingId: 'b2',
      })
    ).toBeUndefined();
  });
});
