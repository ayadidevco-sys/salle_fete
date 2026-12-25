import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/features/auth/AuthContext';
import { getSupabaseClient } from '@/lib/supabase';
import { queryKeys } from '@/lib/queryKeys';
import type {
  AppRole,
  Holiday,
  Season,
  StaffProfile,
  VenueSettings,
} from '@/types/database';
import {
  OFFICIAL_TN_HOLIDAYS,
  type HolidayFormValues,
  type SeasonFormValues,
  type VenueSettingsFormValues,
} from './settings.schema';

export function useVenueSettingsQuery() {
  const { isAuthenticated } = useAuth();
  return useQuery<VenueSettings | null>({
    queryKey: queryKeys.venueSettings(),
    enabled: isAuthenticated,
    queryFn: async () => {
      const supabase = getSupabaseClient();
      const { data, error } = await supabase
        .from('venue_settings')
        .select('*')
        .eq('id', 1)
        .maybeSingle();
      if (error) throw error;
      return (data as VenueSettings | null) ?? null;
    },
  });
}

export function useSaveVenueSettings() {
  const queryClient = useQueryClient();
  return useMutation<VenueSettings, unknown, VenueSettingsFormValues>({
    mutationFn: async (values) => {
      const supabase = getSupabaseClient();
      const payload = {
        id: 1,
        name: values.name,
        name_ar: values.name_ar || null,
        tagline: values.tagline || null,
        tagline_ar: values.tagline_ar || null,
        address: values.address,
        address_ar: values.address_ar || null,
        phone: values.phone,
        email: values.email || null,
        matricule_fiscal: values.matricule_fiscal || null,
        contract_prefix: values.contract_prefix,
        receipt_prefix: values.receipt_prefix,
        contract_terms_fr: values.contract_terms_fr || null,
        contract_terms_ar: values.contract_terms_ar || null,
      };
      const { data: existing } = await supabase
        .from('venue_settings')
        .select('id')
        .eq('id', 1)
        .maybeSingle();

      const { data, error } = existing
        ? await supabase
            .from('venue_settings')
            .update(payload)
            .eq('id', 1)
            .select('*')
            .single()
        : await supabase.from('venue_settings').insert(payload).select('*').single();
      if (error) throw error;
      return data as VenueSettings;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.venueSettings() });
      void queryClient.invalidateQueries({ queryKey: ['bookings'] });
      void queryClient.invalidateQueries({ queryKey: ['payments'] });
    },
  });
}

export function useSeasonsQuery() {
  const { isAuthenticated } = useAuth();
  return useQuery<Season[]>({
    queryKey: queryKeys.seasons(),
    enabled: isAuthenticated,
    queryFn: async () => {
      const supabase = getSupabaseClient();
      const { data, error } = await supabase
        .from('seasons')
        .select('*')
        .order('start_month', { ascending: true })
        .order('start_day', { ascending: true });
      if (error) throw error;
      return (data ?? []) as Season[];
    },
  });
}

export function useSaveSeason() {
  const queryClient = useQueryClient();
  return useMutation<Season, unknown, { values: SeasonFormValues; editingId?: string }>({
    mutationFn: async ({ values, editingId }) => {
      const supabase = getSupabaseClient();
      const payload = {
        name: values.name,
        name_ar: values.name_ar || null,
        start_month: values.start_month,
        start_day: values.start_day,
        end_month: values.end_month,
        end_day: values.end_day,
        is_active: values.is_active,
      };
      if (editingId) {
        const { data, error } = await supabase
          .from('seasons')
          .update(payload)
          .eq('id', editingId)
          .select('*')
          .single();
        if (error) throw error;
        return data as Season;
      }
      const { data, error } = await supabase.from('seasons').insert(payload).select('*').single();
      if (error) throw error;
      return data as Season;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.seasons() });
      void queryClient.invalidateQueries({ queryKey: ['calendar'] });
      void queryClient.invalidateQueries({ queryKey: ['bookings'] });
    },
  });
}

export function useDeleteSeason() {
  const queryClient = useQueryClient();
  return useMutation<void, unknown, string>({
    mutationFn: async (id) => {
      const supabase = getSupabaseClient();
      const { error } = await supabase.from('seasons').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.seasons() });
      void queryClient.invalidateQueries({ queryKey: ['calendar'] });
    },
  });
}

export function useHolidaysQuery() {
  const { isAuthenticated } = useAuth();
  return useQuery<Holiday[]>({
    queryKey: queryKeys.holidays(),
    enabled: isAuthenticated,
    queryFn: async () => {
      const supabase = getSupabaseClient();
      const { data, error } = await supabase.from('holidays').select('*').order('name', { ascending: true });
      if (error) throw error;
      return (data ?? []) as Holiday[];
    },
  });
}

export function useSaveHoliday() {
  const queryClient = useQueryClient();
  return useMutation<Holiday, unknown, { values: HolidayFormValues; editingId?: string }>({
    mutationFn: async ({ values, editingId }) => {
      const supabase = getSupabaseClient();
      const isRecurring = values.calendar_type === 'GREGORIAN' && values.is_recurring;
      const payload = {
        name: values.name,
        name_ar: values.name_ar || null,
        calendar_type: values.calendar_type,
        is_recurring: isRecurring,
        month_day: isRecurring ? values.date.slice(5, 10) : null,
        holiday_date: isRecurring ? null : values.date,
      };
      if (editingId) {
        const { data, error } = await supabase
          .from('holidays')
          .update(payload)
          .eq('id', editingId)
          .select('*')
          .single();
        if (error) throw error;
        return data as Holiday;
      }
      const { data, error } = await supabase.from('holidays').insert(payload).select('*').single();
      if (error) throw error;
      return data as Holiday;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.holidays() });
      void queryClient.invalidateQueries({ queryKey: ['calendar'] });
      void queryClient.invalidateQueries({ queryKey: ['bookings'] });
    },
  });
}

export function useDeleteHoliday() {
  const queryClient = useQueryClient();
  return useMutation<void, unknown, string>({
    mutationFn: async (id) => {
      const supabase = getSupabaseClient();
      const { error } = await supabase.from('holidays').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.holidays() });
      void queryClient.invalidateQueries({ queryKey: ['calendar'] });
    },
  });
}

export function useSeedOfficialTnHolidays() {
  const queryClient = useQueryClient();
  return useMutation<number, unknown, Holiday[]>({
    mutationFn: async (existing) => {
      const existingMonthDays = new Set(
        existing.filter((h) => h.is_recurring && h.month_day).map((h) => h.month_day!)
      );
      const missing = OFFICIAL_TN_HOLIDAYS.filter((h) => !existingMonthDays.has(h.month_day));
      if (missing.length === 0) return 0;

      const supabase = getSupabaseClient();
      const { error } = await supabase.from('holidays').insert(
        missing.map((h) => ({
          name: h.name,
          name_ar: h.name_ar,
          month_day: h.month_day,
          holiday_date: null,
          is_recurring: true,
          calendar_type: h.calendar_type,
        }))
      );
      if (error) throw error;
      return missing.length;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.holidays() });
      void queryClient.invalidateQueries({ queryKey: ['calendar'] });
    },
  });
}

export function useStaffListQuery() {
  const { isAuthenticated } = useAuth();
  return useQuery<StaffProfile[]>({
    queryKey: queryKeys.staffList(),
    enabled: isAuthenticated,
    queryFn: async () => {
      const supabase = getSupabaseClient();
      const { data, error } = await supabase
        .from('staff_profiles')
        .select('*')
        .order('created_at', { ascending: true });
      if (error) throw error;
      return (data ?? []) as StaffProfile[];
    },
  });
}

export function useUpdateStaffProfile() {
  const queryClient = useQueryClient();
  return useMutation<
    StaffProfile,
    unknown,
    { firebaseUid: string; app_role?: AppRole; is_active?: boolean }
  >({
    mutationFn: async ({ firebaseUid, app_role, is_active }) => {
      const supabase = getSupabaseClient();
      const update: Partial<Pick<StaffProfile, 'app_role' | 'is_active'>> = {};
      if (app_role !== undefined) update.app_role = app_role;
      if (is_active !== undefined) update.is_active = is_active;
      const { data, error } = await supabase
        .from('staff_profiles')
        .update(update)
        .eq('firebase_uid', firebaseUid)
        .select('*')
        .single();
      if (error) throw error;
      return data as StaffProfile;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.staffList() });
    },
  });
}
