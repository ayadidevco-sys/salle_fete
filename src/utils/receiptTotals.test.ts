import { describe, expect, it } from 'vitest';
import type { Payment } from '@/types/database';
import { computeReceiptCumulativeTotals } from './receiptTotals';

function makePayment(overrides: Partial<Payment> & Pick<Payment, 'id' | 'amount_millimes'>): Payment {
  return {
    receipt_number: overrides.id,
    booking_id: 'b-1',
    tx_type: 'PAYMENT',
    method: 'CASH',
    check_number: null,
    bank_name: null,
    check_due_date: null,
    check_status: null,
    payment_date: '2026-12-25',
    notes: null,
    recorded_by: 'u-1',
    created_at: '2026-12-25T10:00:00Z',
    ...overrides,
  };
}

describe('computeReceiptCumulativeTotals', () => {
  it('computes exact historical balances across cash, bounced cheque, and final cash', () => {
    const totalNet = 7_200_000;
    const rec1 = makePayment({
      id: 'rec-1',
      amount_millimes: 5_000_000,
      method: 'CASH',
      created_at: '2026-12-25T10:00:00Z',
    });
    const rec2 = makePayment({
      id: 'rec-2',
      amount_millimes: 2_200_000,
      method: 'CHECK',
      check_status: 'BOUNCED',
      created_at: '2026-12-25T10:05:00Z',
    });
    const rec3 = makePayment({
      id: 'rec-3',
      amount_millimes: 2_200_000,
      method: 'CASH',
      created_at: '2026-12-25T10:10:00Z',
    });

    const all = [rec3, rec2, rec1]; // intentionally unsorted (DESC like DB query)

    expect(computeReceiptCumulativeTotals(rec1, all, totalNet)).toEqual({
      totalPaidMillimes: 5_000_000,
      balanceDueMillimes: 2_200_000,
    });
    expect(computeReceiptCumulativeTotals(rec2, all, totalNet)).toEqual({
      totalPaidMillimes: 5_000_000,
      balanceDueMillimes: 2_200_000,
    });
    expect(computeReceiptCumulativeTotals(rec3, all, totalNet)).toEqual({
      totalPaidMillimes: 7_200_000,
      balanceDueMillimes: 0,
    });
  });

  it('includes the newly inserted target payment even when missing from stale list', () => {
    const rec1 = makePayment({
      id: 'rec-1',
      amount_millimes: 5_000_000,
      created_at: '2026-12-25T10:00:00Z',
    });
    const rec3 = makePayment({
      id: 'rec-3',
      amount_millimes: 2_200_000,
      created_at: '2026-12-25T10:10:00Z',
    });

    // Stale list only contains rec1
    expect(computeReceiptCumulativeTotals(rec3, [rec1], 7_200_000)).toEqual({
      totalPaidMillimes: 7_200_000,
      balanceDueMillimes: 0,
    });
  });

  it('excludes PENDING cheques and handles cleared refunds', () => {
    const rec1 = makePayment({
      id: 'rec-1',
      amount_millimes: 3_000_000,
      created_at: '2026-12-25T10:00:00Z',
    });
    const pendingCheque = makePayment({
      id: 'rec-2',
      amount_millimes: 1_000_000,
      method: 'CHECK',
      check_status: 'PENDING',
      created_at: '2026-12-25T10:05:00Z',
    });
    const refund = makePayment({
      id: 'rec-3',
      tx_type: 'REFUND',
      amount_millimes: 500_000,
      created_at: '2026-12-25T10:10:00Z',
    });

    expect(
      computeReceiptCumulativeTotals(pendingCheque, [rec1, pendingCheque, refund], 5_000_000)
    ).toEqual({
      totalPaidMillimes: 3_000_000,
      balanceDueMillimes: 2_000_000,
    });
    expect(
      computeReceiptCumulativeTotals(refund, [rec1, pendingCheque, refund], 5_000_000)
    ).toEqual({
      totalPaidMillimes: 2_500_000,
      balanceDueMillimes: 2_500_000,
    });
  });
});
