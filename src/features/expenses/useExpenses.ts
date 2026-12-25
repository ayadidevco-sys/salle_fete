import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/features/auth/AuthContext';
import { getSupabaseClient } from '@/lib/supabase';
import { queryKeys } from '@/lib/queryKeys';
import type { BookingWithBalance, Expense, Hall } from '@/types/database';
import { parseTndInputToMillimes } from '@/utils/currency';
import type { ExpenseFormValues } from './expenses.schema';

export const RECEIPT_BUCKET = 'expense-receipts';

export interface EnrichedExpense extends Expense {
  hall: Hall | null;
  booking: BookingWithBalance | null;
}

export interface ExpensesWorkspaceData {
  expenses: EnrichedExpense[];
  halls: Hall[];
  bookings: BookingWithBalance[];
}

function sanitizeFileName(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80);
}

export function useExpensesWorkspace() {
  const { isAuthenticated } = useAuth();

  return useQuery<ExpensesWorkspaceData>({
    queryKey: queryKeys.expenses({ scope: 'workspace' }),
    enabled: isAuthenticated,
    queryFn: async () => {
      const supabase = getSupabaseClient();
      const [expensesRes, hallsRes, bookingsRes] = await Promise.all([
        supabase
          .from('expenses')
          .select('*')
          .order('expense_date', { ascending: false })
          .order('created_at', { ascending: false }),
        supabase.from('halls').select('*').order('sort_order', { ascending: true }),
        supabase.from('bookings_with_balance').select('*').order('event_date', { ascending: false }),
      ]);

      if (expensesRes.error) throw expensesRes.error;
      if (hallsRes.error) throw hallsRes.error;
      if (bookingsRes.error) throw bookingsRes.error;

      const halls = (hallsRes.data ?? []) as Hall[];
      const bookings = (bookingsRes.data ?? []) as BookingWithBalance[];
      const hallMap = new Map<string, Hall>(halls.map((h) => [h.id, h]));
      const bookingMap = new Map<string, BookingWithBalance>(bookings.map((b) => [b.id, b]));

      const expenses: EnrichedExpense[] = ((expensesRes.data ?? []) as Expense[]).map((e) => ({
        ...e,
        hall: e.hall_id ? hallMap.get(e.hall_id) ?? null : null,
        booking: e.booking_id ? bookingMap.get(e.booking_id) ?? null : null,
      }));

      return { expenses, halls, bookings };
    },
  });
}

export async function getExpenseReceiptSignedUrl(storagePath: string): Promise<string> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase.storage
    .from(RECEIPT_BUCKET)
    .createSignedUrl(storagePath, 60);
  if (error || !data?.signedUrl) {
    throw error ?? new Error('Unable to generate signed URL');
  }
  return data.signedUrl;
}

export function useSaveExpense() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation<
    Expense,
    unknown,
    {
      values: ExpenseFormValues;
      editingId?: string;
      existingReceiptUrl?: string | null;
      receiptFile?: File | null;
    }
  >({
    mutationFn: async ({ values, editingId, existingReceiptUrl = null, receiptFile }) => {
      if (!user) throw new Error('Authentication required');
      const supabase = getSupabaseClient();

      let receiptPath = existingReceiptUrl;
      let uploadedPath: string | null = null;
      if (receiptFile) {
        const path = `${user.uid}/${Date.now()}-${sanitizeFileName(receiptFile.name)}`;
        const { error: uploadErr } = await supabase.storage
          .from(RECEIPT_BUCKET)
          .upload(path, receiptFile, {
            cacheControl: '3600',
            upsert: false,
            contentType: receiptFile.type,
          });
        if (uploadErr) throw uploadErr;
        uploadedPath = path;
        receiptPath = path;
      }

      const payload = {
        category: values.category,
        label: values.label.trim(),
        amount_millimes: parseTndInputToMillimes(values.amount_tnd),
        payment_method: values.payment_method,
        expense_date: values.expense_date,
        hall_id: values.hall_id || null,
        booking_id: values.booking_id || null,
        notes: values.notes.trim() || null,
        receipt_url: receiptPath,
      };

      try {
        if (editingId) {
          const { data, error } = await supabase
            .from('expenses')
            .update(payload)
            .eq('id', editingId)
            .select('*')
            .single();
          if (error) throw error;

          // Best-effort cleanup of superseded receipt object after DB update succeeds
          if (uploadedPath && existingReceiptUrl && existingReceiptUrl !== uploadedPath) {
            await supabase.storage.from(RECEIPT_BUCKET).remove([existingReceiptUrl]);
          }
          return data as Expense;
        }

        const { data, error } = await supabase
          .from('expenses')
          .insert({ ...payload, recorded_by: user.uid })
          .select('*')
          .single();
        if (error) throw error;
        return data as Expense;
      } catch (err) {
        // Remove newly uploaded orphan if DB mutation failed
        if (uploadedPath) {
          await supabase.storage.from(RECEIPT_BUCKET).remove([uploadedPath]);
        }
        throw err;
      }
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['expenses'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useDeleteExpense() {
  const queryClient = useQueryClient();

  return useMutation<void, unknown, { id: string; receiptUrl?: string | null }>({
    mutationFn: async ({ id, receiptUrl }) => {
      const supabase = getSupabaseClient();
      const { error } = await supabase.from('expenses').delete().eq('id', id);
      if (error) throw error;

      if (receiptUrl) {
        await supabase.storage.from(RECEIPT_BUCKET).remove([receiptUrl]);
      }
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['expenses'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}
