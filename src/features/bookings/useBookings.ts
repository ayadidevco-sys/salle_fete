import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/features/auth/AuthContext';
import { getSupabaseClient } from '@/lib/supabase';
import { queryKeys } from '@/lib/queryKeys';
import type {
  BookingExtra,
  BookingStatus,
  BookingWithBalance,
  Client,
  Hall,
  HallRateCard,
  Holiday,
  Payment,
  RateTier,
  Season,
  VenueSettings,
} from '@/types/database';
import { tndToMillimes } from '@/utils/currency';
import type { BookingFormValues } from './bookings.schema';

export interface EnrichedBooking extends BookingWithBalance {
  hall: Hall | null;
  client: Client | null;
}

export interface BookingsWorkspaceData {
  bookings: EnrichedBooking[];
  halls: Hall[];
  rateCards: HallRateCard[];
  clients: Client[];
  seasons: Season[];
  holidays: Holiday[];
  venueSettings: VenueSettings | null;
}

export function useBookingsWorkspace() {
  const { isAuthenticated } = useAuth();

  return useQuery<BookingsWorkspaceData>({
    queryKey: queryKeys.bookings({ scope: 'workspace' }),
    enabled: isAuthenticated,
    queryFn: async () => {
      const supabase = getSupabaseClient();
      const [bookingsRes, hallsRes, rateCardsRes, clientsRes, seasonsRes, holidaysRes, venueRes] =
        await Promise.all([
          supabase.from('bookings_with_balance').select('*').order('event_date', { ascending: false }),
          supabase.from('halls').select('*').order('sort_order', { ascending: true }).order('name', { ascending: true }),
          supabase.from('hall_rate_cards').select('*'),
          supabase.from('clients').select('*').order('full_name', { ascending: true }),
          supabase.from('seasons').select('*').eq('is_active', true),
          supabase.from('holidays').select('*'),
          supabase.from('venue_settings').select('*').eq('id', 1).maybeSingle(),
        ]);

      if (bookingsRes.error) throw bookingsRes.error;
      if (hallsRes.error) throw hallsRes.error;
      if (rateCardsRes.error) throw rateCardsRes.error;
      if (clientsRes.error) throw clientsRes.error;
      if (seasonsRes.error) throw seasonsRes.error;
      if (holidaysRes.error) throw holidaysRes.error;

      const halls = (hallsRes.data ?? []) as Hall[];
      const clients = (clientsRes.data ?? []) as Client[];
      const hallMap = new Map<string, Hall>(halls.map((h) => [h.id, h]));
      const clientMap = new Map<string, Client>(clients.map((c) => [c.id, c]));

      const bookings: EnrichedBooking[] = ((bookingsRes.data ?? []) as BookingWithBalance[]).map(
        (b) => ({
          ...b,
          hall: hallMap.get(b.hall_id) ?? null,
          client: clientMap.get(b.client_id) ?? null,
        })
      );

      return {
        bookings,
        halls,
        rateCards: (rateCardsRes.data ?? []) as HallRateCard[],
        clients,
        seasons: (seasonsRes.data ?? []) as Season[],
        holidays: (holidaysRes.data ?? []) as Holiday[],
        venueSettings: (venueRes.data as VenueSettings | null) ?? null,
      };
    },
  });
}

export function useBookingDetailData(bookingId: string | null) {
  const { isAuthenticated } = useAuth();

  return useQuery<{ extras: BookingExtra[]; payments: Payment[] }>({
    queryKey: queryKeys.bookingDetail(bookingId ?? ''),
    enabled: isAuthenticated && Boolean(bookingId),
    queryFn: async () => {
      const supabase = getSupabaseClient();
      const [extrasRes, paymentsRes] = await Promise.all([
        supabase.from('booking_extras').select('*').eq('booking_id', bookingId!),
        supabase
          .from('payments')
          .select('*')
          .eq('booking_id', bookingId!)
          .order('payment_date', { ascending: false }),
      ]);
      if (extrasRes.error) throw extrasRes.error;
      if (paymentsRes.error) throw paymentsRes.error;
      return {
        extras: (extrasRes.data ?? []) as BookingExtra[],
        payments: (paymentsRes.data ?? []) as Payment[],
      };
    },
  });
}

export interface SaveBookingInput {
  values: BookingFormValues;
  appliedTier: RateTier;
  basePriceMillimes: number;
  status: BookingStatus;
  editingBookingId?: string;
}

function invalidateBookingRelated(qc: ReturnType<typeof useQueryClient>) {
  void qc.invalidateQueries({ queryKey: ['bookings'] });
  void qc.invalidateQueries({ queryKey: ['calendar'] });
  void qc.invalidateQueries({ queryKey: ['clients'] });
  void qc.invalidateQueries({ queryKey: ['payments'] });
  void qc.invalidateQueries({ queryKey: ['dashboard'] });
}

export function useSaveBooking() {
  const { user } = useAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (input: SaveBookingInput) => {
      if (!user) throw new Error('UNAUTHENTICATED');
      const supabase = getSupabaseClient();
      const { values, appliedTier, basePriceMillimes, status, editingBookingId } = input;

      let clientId = values.client_id ?? '';
      if (values.clientMode === 'new' && values.newClient) {
        const { data: createdClient, error: clientError } = await supabase
          .from('clients')
          .insert({
            full_name: values.newClient.full_name,
            phone: values.newClient.phone,
            secondary_phone: values.newClient.secondary_phone || null,
            email: values.newClient.email || null,
            cin: values.newClient.cin || null,
            created_by: user.uid,
          })
          .select('id')
          .single();
        if (clientError) throw clientError;
        clientId = (createdClient as { id: string }).id;
      }

      const extrasTotalMillimes = values.extras.reduce(
        (sum, e) => sum + e.quantity * tndToMillimes(e.unitPriceTnd),
        0
      );
      const discountMillimes = tndToMillimes(values.discountTnd);
      const totalPriceMillimes = Math.max(0, basePriceMillimes + extrasTotalMillimes - discountMillimes);

      let bookingRecord: { id: string; reference_code: string };

      if (editingBookingId) {
        const { data, error } = await supabase
          .from('bookings')
          .update({
            hall_id: values.hall_id,
            client_id: clientId,
            event_date: values.event_date,
            time_slot: values.time_slot,
            event_type: values.event_type,
            guest_count: values.guest_count,
            applied_tier: appliedTier,
            base_price_millimes: basePriceMillimes,
            extras_total_millimes: extrasTotalMillimes,
            discount_millimes: discountMillimes,
            discount_reason: values.discount_reason || null,
            total_price_millimes: totalPriceMillimes,
            notes: values.notes || null,
            updated_by: user.uid,
          })
          .eq('id', editingBookingId)
          .select('id, reference_code')
          .single();
        if (error) throw error;
        bookingRecord = data as { id: string; reference_code: string };

        // Replace extras atomically
        const { error: delExtrasErr } = await supabase
          .from('booking_extras')
          .delete()
          .eq('booking_id', editingBookingId);
        if (delExtrasErr) throw delExtrasErr;
      } else {
        const { data, error } = await supabase
          .from('bookings')
          .insert({
            reference_code: '', // trigger generates CTR-YYYY-XXXX
            hall_id: values.hall_id,
            client_id: clientId,
            event_date: values.event_date,
            time_slot: values.time_slot,
            event_type: values.event_type,
            guest_count: values.guest_count,
            applied_tier: appliedTier,
            base_price_millimes: basePriceMillimes,
            extras_total_millimes: extrasTotalMillimes,
            discount_millimes: discountMillimes,
            discount_reason: values.discount_reason || null,
            total_price_millimes: totalPriceMillimes,
            status,
            notes: values.notes || null,
            created_by: user.uid,
          })
          .select('id, reference_code')
          .single();
        if (error) throw error;
        bookingRecord = data as { id: string; reference_code: string };
      }

      if (values.extras.length > 0) {
        const { error: extrasErr } = await supabase.from('booking_extras').insert(
          values.extras.map((e) => ({
            booking_id: bookingRecord.id,
            label: e.label,
            quantity: e.quantity,
            unit_price_millimes: tndToMillimes(e.unitPriceTnd),
          }))
        );
        if (extrasErr) throw extrasErr;
      }

      // Record initial deposit payment only on creation (strictly >= 1 millime)
      const depositMillimes = tndToMillimes(values.depositTnd);
      if (!editingBookingId && depositMillimes > 0) {
        const { error: payErr } = await supabase.from('payments').insert({
          receipt_number: '', // trigger generates REC-YYYY-XXXX
          booking_id: bookingRecord.id,
          tx_type: 'PAYMENT',
          amount_millimes: depositMillimes,
          method: values.paymentMethod,
          check_number: values.paymentMethod === 'CHECK' ? values.check_number || null : null,
          bank_name: values.paymentMethod === 'CHECK' ? values.bank_name || null : null,
          check_due_date: values.paymentMethod === 'CHECK' ? values.check_due_date || null : null,
          check_status: values.paymentMethod === 'CHECK' ? 'PENDING' : null,
          recorded_by: user.uid,
        });
        if (payErr) throw payErr;
      }

      return bookingRecord;
    },
    onSuccess: () => invalidateBookingRelated(qc),
  });
}

export function useUpdateBookingStatus() {
  const { user } = useAuth();
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (input: { id: string; status: BookingStatus; reason?: string }) => {
      if (!user) throw new Error('UNAUTHENTICATED');
      const supabase = getSupabaseClient();
      const { error } = await supabase
        .from('bookings')
        .update({
          status: input.status,
          cancellation_reason: input.status === 'CANCELLED' ? input.reason ?? null : null,
          updated_by: user.uid,
        })
        .eq('id', input.id);
      if (error) throw error;
    },
    onSuccess: () => invalidateBookingRelated(qc),
  });
}

export function useDeleteBooking() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: async (id: string) => {
      const supabase = getSupabaseClient();
      const { error } = await supabase.from('bookings').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => invalidateBookingRelated(qc),
  });
}
