import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/features/auth/AuthContext';
import { getSupabaseClient } from '@/lib/supabase';
import { queryKeys } from '@/lib/queryKeys';
import type {
  AppLang,
  BookingWithBalance,
  Client,
  Expense,
  Hall,
  Payment,
} from '@/types/database';
import { millimesToTnd } from '@/utils/currency';
import { getLocalizedField, getMonthLabel } from '@/utils/i18nHelpers';

interface DashboardRawData {
  bookings: BookingWithBalance[];
  payments: Payment[];
  expenses: Expense[];
  halls: Hall[];
  clients: Client[];
}

export interface MonthlyCashflowPoint {
  monthKey: string;
  label: string;
  revenue: number;
  collected: number;
  expenses: number;
}

export interface HallRevenueSlice {
  id: string;
  name: string;
  color: string;
  revenueMillimes: number;
  percentage: number;
}

export interface UpcomingEventItem extends BookingWithBalance {
  client: Client | null;
  hall: Hall | null;
}

export interface DashboardAlert {
  id: string;
  kind: 'bounced' | 'chequeDue' | 'unpaid';
  title: string;
  subtitle: string;
  date: string;
  amountMillimes: number;
  href: string;
}

export function useDashboardRawData(selectedMonthKey: string) {
  const { isAuthenticated } = useAuth();

  return useQuery<DashboardRawData>({
    queryKey: queryKeys.dashboard(selectedMonthKey),
    enabled: isAuthenticated,
    queryFn: async () => {
      const supabase = getSupabaseClient();
      const [bookingsRes, paymentsRes, expensesRes, hallsRes, clientsRes] = await Promise.all([
        supabase.from('bookings_with_balance').select('*').order('event_date', { ascending: true }),
        supabase.from('payments').select('*').order('payment_date', { ascending: false }),
        supabase.from('expenses').select('*').order('expense_date', { ascending: false }),
        supabase.from('halls').select('*').order('sort_order', { ascending: true }),
        supabase.from('clients').select('*'),
      ]);

      if (bookingsRes.error) throw bookingsRes.error;
      if (paymentsRes.error) throw paymentsRes.error;
      if (expensesRes.error) throw expensesRes.error;
      if (hallsRes.error) throw hallsRes.error;
      if (clientsRes.error) throw clientsRes.error;

      return {
        bookings: (bookingsRes.data ?? []) as BookingWithBalance[],
        payments: (paymentsRes.data ?? []) as Payment[],
        expenses: (expensesRes.data ?? []) as Expense[],
        halls: (hallsRes.data ?? []) as Hall[],
        clients: (clientsRes.data ?? []) as Client[],
      };
    },
  });
}

function getDaysInMonth(monthKey: string): number {
  const [yStr, mStr] = monthKey.split('-');
  return new Date(Number(yStr), Number(mStr), 0).getDate();
}

export function useDashboardMetrics(selectedMonthKey: string, lang: AppLang) {
  const rawQuery = useDashboardRawData(selectedMonthKey);

  const metrics = useMemo(() => {
    const data = rawQuery.data;
    if (!data) return null;

    const { bookings, payments, expenses, halls, clients } = data;
    const hallMap = new Map<string, Hall>(halls.map((h) => [h.id, h]));
    const clientMap = new Map<string, Client>(clients.map((c) => [c.id, c]));
    const activeHalls = halls.filter((h) => h.is_active);

    // Month-scoped KPIs
    const monthBookings = bookings.filter(
      (b) => b.status !== 'CANCELLED' && b.event_date.startsWith(selectedMonthKey)
    );
    const revenueMillimes = monthBookings.reduce((s, b) => s + b.total_price_millimes, 0);
    const balanceDueMillimes = monthBookings.reduce(
      (s, b) => s + Math.max(0, b.balance_due_millimes),
      0
    );
    const unpaidContractsCount = monthBookings.filter((b) => b.balance_due_millimes > 0).length;

    const monthExpensesMillimes = expenses
      .filter((e) => e.expense_date.startsWith(selectedMonthKey))
      .reduce((s, e) => s + e.amount_millimes, 0);

    const monthCollectedMillimes = payments
      .filter((p) => p.payment_date.startsWith(selectedMonthKey))
      .reduce((s, p) => {
        if (p.method === 'CHECK' && p.check_status !== 'CLEARED') return s;
        if (p.tx_type === 'REFUND') return s - p.amount_millimes;
        return s + p.amount_millimes;
      }, 0);

    const collectedPct =
      revenueMillimes > 0
        ? Math.min(100, Math.max(0, Math.round((monthCollectedMillimes / revenueMillimes) * 100)))
        : 0;

    // Slot-accurate occupancy (DAY=1, NIGHT=1, FULL_DAY=2)
    const usedSlots = monthBookings.reduce(
      (sum, b) => sum + (b.time_slot === 'FULL_DAY' ? 2 : 1),
      0
    );
    const totalSlots = Math.max(1, activeHalls.length * getDaysInMonth(selectedMonthKey) * 2);
    const occupancyPct = Math.min(100, Math.round((usedSlots / totalSlots) * 100));

    // 6-month cashflow series ending at selectedMonthKey
    const [selY, selM] = selectedMonthKey.split('-').map(Number);
    const cashflow: MonthlyCashflowPoint[] = [];
    for (let i = 5; i >= 0; i -= 1) {
      const d = new Date(selY!, selM! - 1 - i, 1);
      const mk = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const rev = bookings
        .filter((b) => b.status !== 'CANCELLED' && b.event_date.startsWith(mk))
        .reduce((s, b) => s + b.total_price_millimes, 0);
      const col = payments
        .filter((p) => p.payment_date.startsWith(mk))
        .reduce((s, p) => {
          if (p.method === 'CHECK' && p.check_status !== 'CLEARED') return s;
          if (p.tx_type === 'REFUND') return s - p.amount_millimes;
          return s + p.amount_millimes;
        }, 0);
      const exp = expenses
        .filter((e) => e.expense_date.startsWith(mk))
        .reduce((s, e) => s + e.amount_millimes, 0);

      cashflow.push({
        monthKey: mk,
        label: getMonthLabel(d.getMonth() + 1, lang).slice(0, lang === 'ar' ? 12 : 3),
        revenue: Math.round(millimesToTnd(rev)),
        collected: Math.round(millimesToTnd(Math.max(0, col))),
        expenses: Math.round(millimesToTnd(exp)),
      });
    }

    // Distinct-color Hall Distribution Donut
    const hallRevenueMap = new Map<string, number>();
    for (const b of monthBookings) {
      hallRevenueMap.set(b.hall_id, (hallRevenueMap.get(b.hall_id) ?? 0) + b.total_price_millimes);
    }
    const hallSlices: HallRevenueSlice[] = halls
      .map((h) => {
        const rev = hallRevenueMap.get(h.id) ?? 0;
        return {
          id: h.id,
          name: getLocalizedField(h.name, h.name_ar, lang),
          color: h.color_hex,
          revenueMillimes: rev,
          percentage: revenueMillimes > 0 ? Math.round((rev / revenueMillimes) * 100) : 0,
        };
      })
      .filter((s) => s.revenueMillimes > 0)
      .sort((a, b) => b.revenueMillimes - a.revenueMillimes);

    // Upcoming events from REAL current date
    const today = new Date().toISOString().slice(0, 10);
    const upcomingEvents: UpcomingEventItem[] = bookings
      .filter((b) => b.status !== 'CANCELLED' && b.event_date >= today)
      .slice(0, 6)
      .map((b) => ({
        ...b,
        client: clientMap.get(b.client_id) ?? null,
        hall: hallMap.get(b.hall_id) ?? null,
      }));

    // Alerts: bounced cheques, pending cheques due within 7 days, unpaid bookings within 14 days
    const in7Days = new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10);
    const in14Days = new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10);
    const alerts: DashboardAlert[] = [];

    for (const p of payments) {
      if (p.method !== 'CHECK') continue;
      if (p.check_status === 'BOUNCED') {
        alerts.push({
          id: `bounced-${p.id}`,
          kind: 'bounced',
          title: p.receipt_number,
          subtitle: `${p.bank_name ?? ''} ${p.check_number ?? ''}`.trim(),
          date: p.check_due_date ?? p.payment_date,
          amountMillimes: p.amount_millimes,
          href: '/payments?tab=cheques',
        });
      } else if (
        p.check_status === 'PENDING' &&
        p.check_due_date &&
        p.check_due_date <= in7Days
      ) {
        alerts.push({
          id: `due-${p.id}`,
          kind: 'chequeDue',
          title: p.receipt_number,
          subtitle: `${p.bank_name ?? ''} ${p.check_number ?? ''}`.trim(),
          date: p.check_due_date,
          amountMillimes: p.amount_millimes,
          href: '/payments?tab=cheques',
        });
      }
    }

    for (const b of bookings) {
      if (
        b.status !== 'CANCELLED' &&
        b.balance_due_millimes > 0 &&
        b.event_date >= today &&
        b.event_date <= in14Days
      ) {
        const c = clientMap.get(b.client_id);
        alerts.push({
          id: `unpaid-${b.id}`,
          kind: 'unpaid',
          title: b.reference_code,
          subtitle: c?.full_name ?? '',
          date: b.event_date,
          amountMillimes: b.balance_due_millimes,
          href: `/bookings?contract=${b.id}`,
        });
      }
    }

    return {
      revenueMillimes,
      activeContractsCount: monthBookings.length,
      monthCollectedMillimes,
      collectedPct,
      balanceDueMillimes,
      unpaidContractsCount,
      usedSlots,
      totalSlots,
      occupancyPct,
      monthExpensesMillimes,
      cashflow,
      hallSlices,
      upcomingEvents,
      alerts: alerts.slice(0, 6),
    };
  }, [rawQuery.data, selectedMonthKey, lang]);

  return {
    isLoading: rawQuery.isLoading,
    isError: rawQuery.isError,
    metrics,
  };
}
