import type { Payment } from '@/types/database';

export interface ReceiptCumulativeTotals {
  totalPaidMillimes: number;
  balanceDueMillimes: number;
}

function comparePaymentsChronologically(a: Payment, b: Payment): number {
  const byDate = a.payment_date.localeCompare(b.payment_date);
  if (byDate !== 0) return byDate;
  const byCreated = a.created_at.localeCompare(b.created_at);
  if (byCreated !== 0) return byCreated;
  return a.id.localeCompare(b.id);
}

/**
 * Computes the cumulative cleared totals for a contract *as of* a specific receipt.
 * - Counts non-CHECK payments/refunds and CLEARED cheques only.
 * - Excludes PENDING and BOUNCED cheques from totalPaidMillimes.
 * - Always includes `target` in chronological order even if the caller's list is slightly stale.
 */
export function computeReceiptCumulativeTotals(
  target: Payment,
  bookingPayments: Payment[],
  totalPriceMillimes: number
): ReceiptCumulativeTotals {
  const byId = new Map<string, Payment>();
  for (const p of bookingPayments) {
    if (p.booking_id === target.booking_id) {
      byId.set(p.id, p);
    }
  }
  byId.set(target.id, target);

  const ordered = [...byId.values()].sort(comparePaymentsChronologically);
  let totalPaid = 0;

  for (const p of ordered) {
    const isCleared = p.method !== 'CHECK' || p.check_status === 'CLEARED';
    if (isCleared) {
      totalPaid += p.tx_type === 'REFUND' ? -p.amount_millimes : p.amount_millimes;
    }
    if (p.id === target.id) {
      break;
    }
  }

  return {
    totalPaidMillimes: totalPaid,
    balanceDueMillimes: Math.max(0, totalPriceMillimes - totalPaid),
  };
}
