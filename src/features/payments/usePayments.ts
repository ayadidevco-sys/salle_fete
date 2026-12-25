import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/features/auth/AuthContext';
import { getSupabaseClient } from '@/lib/supabase';
import { queryKeys } from '@/lib/queryKeys';
import type {
  BookingWithBalance,
  CheckStatus,
  Client,
  Hall,
  Payment,
  VenueSettings,
} from '@/types/database';
import { parseTndInputToMillimes } from '@/utils/currency';
import type { PaymentFormValues } from './payments.schema';

export interface EnrichedBookingSummary extends BookingWithBalance {
  client: Client | null;
  hall: Hall | null;
}

export interface EnrichedPayment extends Payment {
  booking: EnrichedBookingSummary | null;
}

export interface PaymentsWorkspaceData {
  payments: EnrichedPayment[];
  bookings: EnrichedBookingSummary[];
  venueSettings: VenueSettings | null;
}

export function isRefundExceedsPaidError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const err = error as { code?: string; message?: string; details?: string };
  const combined = `${err.code ?? ''} ${err.message ?? ''} ${err.details ?? ''}`.toUpperCase();
  return err.code === 'P0002' || combined.includes('REFUND_EXCEEDS_PAID');
}

export function usePaymentsWorkspace() {
  const { isAuthenticated } = useAuth();

  return useQuery<PaymentsWorkspaceData>({
    queryKey: queryKeys.payments({ scope: 'workspace' }),
    enabled: isAuthenticated,
    queryFn: async () => {
      const supabase = getSupabaseClient();
      const [paymentsRes, bookingsRes, clientsRes, hallsRes, venueRes] = await Promise.all([
        supabase
          .from('payments')
          .select('*')
          .order('payment_date', { ascending: false })
          .order('created_at', { ascending: false }),
        supabase.from('bookings_with_balance').select('*').order('event_date', { ascending: false }),
        supabase.from('clients').select('*'),
        supabase.from('halls').select('*'),
        supabase.from('venue_settings').select('*').eq('id', 1).maybeSingle(),
      ]);

      if (paymentsRes.error) throw paymentsRes.error;
      if (bookingsRes.error) throw bookingsRes.error;
      if (clientsRes.error) throw clientsRes.error;
      if (hallsRes.error) throw hallsRes.error;

      const clientMap = new Map<string, Client>(
        ((clientsRes.data ?? []) as Client[]).map((c) => [c.id, c])
      );
      const hallMap = new Map<string, Hall>(
        ((hallsRes.data ?? []) as Hall[]).map((h) => [h.id, h])
      );

      const bookings: EnrichedBookingSummary[] = (
        (bookingsRes.data ?? []) as BookingWithBalance[]
      ).map((b) => ({
        ...b,
        client: clientMap.get(b.client_id) ?? null,
        hall: hallMap.get(b.hall_id) ?? null,
      }));
      const bookingMap = new Map<string, EnrichedBookingSummary>(bookings.map((b) => [b.id, b]));

      const payments: EnrichedPayment[] = ((paymentsRes.data ?? []) as Payment[]).map((p) => ({
        ...p,
        booking: bookingMap.get(p.booking_id) ?? null,
      }));

      return {
        payments,
        bookings,
        venueSettings: (venueRes.data as VenueSettings | null) ?? null,
      };
    },
  });
}

export function useRecordPayment() {
  const queryClient = useQueryClient();
  const { user, appRole } = useAuth();

  return useMutation<Payment, unknown, PaymentFormValues>({
    mutationFn: async (values) => {
      if (!user) {
        throw new Error('Authentication required');
      }
      const supabase = getSupabaseClient();
      const amountMillimes = parseTndInputToMillimes(values.amount_tnd);
      const isCheck = values.method === 'CHECK';
      const initialCheckStatus: CheckStatus | null = isCheck
        ? appRole === 'admin'
          ? (values.check_status ?? 'PENDING')
          : 'PENDING'
        : null;

      const payload = {
        booking_id: values.booking_id,
        tx_type: values.tx_type,
        amount_millimes: amountMillimes,
        method: values.method,
        check_number: isCheck ? values.check_number.trim() : null,
        bank_name: isCheck ? values.bank_name.trim() : null,
        check_due_date: isCheck ? values.check_due_date : null,
        check_status: initialCheckStatus,
        payment_date: values.payment_date,
        notes: values.notes.trim() || null,
        recorded_by: user.uid,
      };

      const { data, error } = await supabase.from('payments').insert(payload).select('*').single();
      if (error) throw error;
      // Audit trail is recorded authoritatively by DB trigger trg_audit_payments
      return data as Payment;
    },
    onSuccess: (inserted) => {
      void queryClient.invalidateQueries({ queryKey: ['payments'] });
      void queryClient.invalidateQueries({ queryKey: ['bookings'] });
      void queryClient.invalidateQueries({ queryKey: queryKeys.bookingDetail(inserted.booking_id) });
      void queryClient.invalidateQueries({ queryKey: ['calendar'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      void queryClient.invalidateQueries({ queryKey: ['clients'] });
    },
  });
}

export function useUpdateCheckStatus() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation<
    Payment,
    unknown,
    { paymentId: string; bookingId: string; receiptNumber: string; nextStatus: CheckStatus }
  >({
    mutationFn: async ({ paymentId, nextStatus }) => {
      if (!user) {
        throw new Error('Authentication required');
      }
      const supabase = getSupabaseClient();
      const { data, error } = await supabase
        .from('payments')
        .update({ check_status: nextStatus })
        .eq('id', paymentId)
        .select('*')
        .single();

      if (error) throw error;
      // Audit trail is recorded authoritatively by DB trigger trg_audit_payments
      return data as Payment;
    },
    onSuccess: (updated) => {
      void queryClient.invalidateQueries({ queryKey: ['payments'] });
      void queryClient.invalidateQueries({ queryKey: ['bookings'] });
      void queryClient.invalidateQueries({ queryKey: queryKeys.bookingDetail(updated.booking_id) });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      void queryClient.invalidateQueries({ queryKey: ['clients'] });
    },
  });
}
