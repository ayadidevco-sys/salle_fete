import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/features/auth/AuthContext';
import { getSupabaseClient } from '@/lib/supabase';
import { queryKeys } from '@/lib/queryKeys';
import type { BookingWithBalance, Client, Hall } from '@/types/database';
import type { ClientFormValues } from './clients.schema';

export interface ClientBookingItem extends BookingWithBalance {
  hall: Hall | null;
}

export interface EnrichedClient extends Client {
  bookings: ClientBookingItem[];
  eventsCount: number;
  totalBilledMillimes: number;
  balanceDueMillimes: number;
}

export function useClientsWorkspace() {
  const { isAuthenticated } = useAuth();

  return useQuery<EnrichedClient[]>({
    queryKey: queryKeys.clients('workspace', false),
    enabled: isAuthenticated,
    queryFn: async () => {
      const supabase = getSupabaseClient();
      const [clientsRes, bookingsRes, hallsRes] = await Promise.all([
        supabase.from('clients').select('*').order('created_at', { ascending: false }),
        supabase.from('bookings_with_balance').select('*').order('event_date', { ascending: false }),
        supabase.from('halls').select('*'),
      ]);

      if (clientsRes.error) throw clientsRes.error;
      if (bookingsRes.error) throw bookingsRes.error;
      if (hallsRes.error) throw hallsRes.error;

      const hallMap = new Map<string, Hall>(
        ((hallsRes.data ?? []) as Hall[]).map((h) => [h.id, h])
      );

      const bookingsByClient = new Map<string, ClientBookingItem[]>();
      for (const b of (bookingsRes.data ?? []) as BookingWithBalance[]) {
        const list = bookingsByClient.get(b.client_id) ?? [];
        list.push({ ...b, hall: hallMap.get(b.hall_id) ?? null });
        bookingsByClient.set(b.client_id, list);
      }

      return ((clientsRes.data ?? []) as Client[]).map((c) => {
        const clientBookings = bookingsByClient.get(c.id) ?? [];
        const activeBookings = clientBookings.filter((b) => b.status !== 'CANCELLED');
        const totalBilledMillimes = activeBookings.reduce(
          (sum, b) => sum + b.total_price_millimes,
          0
        );
        const balanceDueMillimes = activeBookings.reduce(
          (sum, b) => sum + Math.max(0, b.balance_due_millimes),
          0
        );
        return {
          ...c,
          bookings: clientBookings,
          eventsCount: activeBookings.length,
          totalBilledMillimes,
          balanceDueMillimes,
        };
      });
    },
  });
}

export function useSaveClient() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation<Client, unknown, { values: ClientFormValues; editingId?: string }>({
    mutationFn: async ({ values, editingId }) => {
      if (!user) throw new Error('Authentication required');
      const supabase = getSupabaseClient();

      const payload = {
        full_name: values.full_name.trim(),
        phone: values.phone.trim(),
        secondary_phone: values.secondary_phone.trim() || null,
        cin: values.cin.trim() || null,
        email: values.email.trim() || null,
        address: values.address.trim() || null,
        notes: values.notes.trim() || null,
      };

      if (editingId) {
        const { data, error } = await supabase
          .from('clients')
          .update(payload)
          .eq('id', editingId)
          .select('*')
          .single();
        if (error) throw error;
        return data as Client;
      }

      const { data, error } = await supabase
        .from('clients')
        .insert({ ...payload, created_by: user.uid })
        .select('*')
        .single();
      if (error) throw error;
      return data as Client;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['clients'] });
      void queryClient.invalidateQueries({ queryKey: ['bookings'] });
    },
  });
}
