import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/features/auth/AuthContext';
import { getSupabaseClient } from '@/lib/supabase';
import { queryKeys } from '@/lib/queryKeys';
import type { BookingWithBalance, Hall, Holiday, Season } from '@/types/database';

export interface CalendarBooking extends BookingWithBalance {
  client_name: string;
}

export interface CalendarData {
  halls: Hall[];
  seasons: Season[];
  holidays: Holiday[];
  bookings: CalendarBooking[];
}

function getMonthBounds(year: number, month1Based: number): { start: string; end: string } {
  const m = String(month1Based).padStart(2, '0');
  const lastDay = new Date(Date.UTC(year, month1Based, 0)).getUTCDate();
  return {
    start: `${year}-${m}-01`,
    end: `${year}-${m}-${String(lastDay).padStart(2, '0')}`,
  };
}

/**
 * Fetches active halls, seasons, Tunisian holidays, and non-cancelled bookings for the given month.
 * Gated strictly on `isAuthenticated` so zero anonymous Supabase calls ever fire.
 */
export function useCalendarData(year: number, month1Based: number) {
  const { isAuthenticated } = useAuth();
  const monthKey = `${year}-${String(month1Based).padStart(2, '0')}`;

  return useQuery<CalendarData>({
    queryKey: queryKeys.calendarMonth(monthKey),
    enabled: isAuthenticated,
    queryFn: async () => {
      const supabase = getSupabaseClient();
      const { start, end } = getMonthBounds(year, month1Based);

      const [hallsRes, seasonsRes, holidaysRes, bookingsRes, clientsRes] = await Promise.all([
        supabase
          .from('halls')
          .select('id, name, name_ar, capacity, color_hex, description, description_ar, is_active, sort_order, created_at')
          .eq('is_active', true)
          .order('sort_order', { ascending: true })
          .order('name', { ascending: true }),
        supabase
          .from('seasons')
          .select('id, name, name_ar, start_month, start_day, end_month, end_day, is_active')
          .eq('is_active', true),
        supabase
          .from('holidays')
          .select('id, name, name_ar, holiday_date, month_day, is_recurring, calendar_type'),
        supabase
          .from('bookings_with_balance')
          .select('*')
          .gte('event_date', start)
          .lte('event_date', end)
          .neq('status', 'CANCELLED')
          .order('event_date', { ascending: true }),
        supabase.from('clients').select('id, full_name'),
      ]);

      if (hallsRes.error) throw hallsRes.error;
      if (seasonsRes.error) throw seasonsRes.error;
      if (holidaysRes.error) throw holidaysRes.error;
      if (bookingsRes.error) throw bookingsRes.error;
      if (clientsRes.error) throw clientsRes.error;

      const clientMap = new Map<string, string>();
      for (const c of (clientsRes.data ?? []) as Array<{ id: string; full_name: string }>) {
        clientMap.set(c.id, c.full_name);
      }

      const bookings: CalendarBooking[] = ((bookingsRes.data ?? []) as BookingWithBalance[]).map(
        (b) => ({
          ...b,
          client_name: clientMap.get(b.client_id) ?? '—',
        })
      );

      return {
        halls: (hallsRes.data ?? []) as Hall[],
        seasons: (seasonsRes.data ?? []) as Season[],
        holidays: (holidaysRes.data ?? []) as Holiday[],
        bookings,
      };
    },
  });
}
