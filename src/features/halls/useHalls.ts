import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/features/auth/AuthContext';
import { getSupabaseClient } from '@/lib/supabase';
import { queryKeys } from '@/lib/queryKeys';
import type {
  Amenity,
  Hall,
  HallAmenity,
  HallRateCard,
  HallWithDetails,
} from '@/types/database';
import { parseTndInputToMillimes } from '@/utils/currency';
import { makeRateKey, RATE_TIERS, TIME_SLOTS, type HallFormValues, type RateMatrixKey } from './halls.schema';

export interface HallsWorkspaceData {
  halls: HallWithDetails[];
  amenities: Amenity[];
}

export function useHallsWorkspace(includeArchived = true) {
  const { isAuthenticated } = useAuth();

  return useQuery<HallsWorkspaceData>({
    queryKey: queryKeys.halls(includeArchived),
    enabled: isAuthenticated,
    queryFn: async () => {
      const supabase = getSupabaseClient();
      const hallsQuery = supabase
        .from('halls')
        .select('*')
        .order('sort_order', { ascending: true })
        .order('name', { ascending: true });

      const [hallsRes, ratesRes, amenitiesRes, linksRes] = await Promise.all([
        includeArchived ? hallsQuery : hallsQuery.eq('is_active', true),
        supabase.from('hall_rate_cards').select('*'),
        supabase.from('amenities').select('*').order('name', { ascending: true }),
        supabase.from('hall_amenities').select('*'),
      ]);

      if (hallsRes.error) throw hallsRes.error;
      if (ratesRes.error) throw ratesRes.error;
      if (amenitiesRes.error) throw amenitiesRes.error;
      if (linksRes.error) throw linksRes.error;

      const amenities = (amenitiesRes.data ?? []) as Amenity[];
      const amenityMap = new Map<string, Amenity>(amenities.map((a) => [a.id, a]));
      const ratesByHall = new Map<string, HallRateCard[]>();
      for (const r of (ratesRes.data ?? []) as HallRateCard[]) {
        const list = ratesByHall.get(r.hall_id) ?? [];
        list.push(r);
        ratesByHall.set(r.hall_id, list);
      }

      const amenitiesByHall = new Map<string, Amenity[]>();
      for (const link of (linksRes.data ?? []) as HallAmenity[]) {
        const amenity = amenityMap.get(link.amenity_id);
        if (!amenity) continue;
        const list = amenitiesByHall.get(link.hall_id) ?? [];
        list.push(amenity);
        amenitiesByHall.set(link.hall_id, list);
      }

      const halls: HallWithDetails[] = ((hallsRes.data ?? []) as Hall[]).map((h) => ({
        ...h,
        rate_cards: ratesByHall.get(h.id) ?? [],
        amenities: amenitiesByHall.get(h.id) ?? [],
      }));

      return { halls, amenities };
    },
  });
}

export interface SaveHallInput {
  values: HallFormValues;
  rateMatrixTnd: Record<RateMatrixKey, string>;
  selectedAmenityIds: string[];
  editingHallId?: string;
  nextSortOrder?: number;
}

export function useSaveHall() {
  const queryClient = useQueryClient();

  return useMutation<Hall, unknown, SaveHallInput>({
    mutationFn: async ({
      values,
      rateMatrixTnd,
      selectedAmenityIds,
      editingHallId,
      nextSortOrder = 0,
    }) => {
      const supabase = getSupabaseClient();
      const hallPayload = {
        name: values.name.trim(),
        name_ar: values.name_ar.trim() || null,
        capacity: values.capacity,
        color_hex: values.color_hex,
        description: values.description.trim() || null,
        description_ar: values.description_ar.trim() || null,
        is_active: values.is_active,
      };

      let savedHall: Hall;
      if (editingHallId) {
        const { data, error } = await supabase
          .from('halls')
          .update(hallPayload)
          .eq('id', editingHallId)
          .select('*')
          .single();
        if (error) throw error;
        savedHall = data as Hall;
      } else {
        const { data, error } = await supabase
          .from('halls')
          .insert({ ...hallPayload, sort_order: nextSortOrder })
          .select('*')
          .single();
        if (error) throw error;
        savedHall = data as Hall;
      }

      // Upsert explicit 4×3 rate card rows in integer millimes
      const rateRows = RATE_TIERS.flatMap((tier) =>
        TIME_SLOTS.map((slot) => ({
          hall_id: savedHall.id,
          tier,
          time_slot: slot,
          price_millimes: parseTndInputToMillimes(rateMatrixTnd[makeRateKey(tier, slot)] ?? '0'),
        }))
      );
      const { error: rateError } = await supabase
        .from('hall_rate_cards')
        .upsert(rateRows, { onConflict: 'hall_id,tier,time_slot' });
      if (rateError) throw rateError;

      // Sync hall_amenities join rows
      const { error: delLinksErr } = await supabase
        .from('hall_amenities')
        .delete()
        .eq('hall_id', savedHall.id);
      if (delLinksErr) throw delLinksErr;

      if (selectedAmenityIds.length > 0) {
        const links = selectedAmenityIds.map((amenityId) => ({
          hall_id: savedHall.id,
          amenity_id: amenityId,
        }));
        const { error: insLinksErr } = await supabase.from('hall_amenities').insert(links);
        if (insLinksErr) throw insLinksErr;
      }

      return savedHall;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['halls'] });
      void queryClient.invalidateQueries({ queryKey: ['bookings'] });
      void queryClient.invalidateQueries({ queryKey: ['calendar'] });
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });
}

export function useToggleHallActive() {
  const queryClient = useQueryClient();

  return useMutation<Hall, unknown, { hallId: string; isActive: boolean }>({
    mutationFn: async ({ hallId, isActive }) => {
      const supabase = getSupabaseClient();
      const { data, error } = await supabase
        .from('halls')
        .update({ is_active: isActive })
        .eq('id', hallId)
        .select('*')
        .single();
      if (error) throw error;
      return data as Hall;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['halls'] });
      void queryClient.invalidateQueries({ queryKey: ['calendar'] });
      void queryClient.invalidateQueries({ queryKey: ['bookings'] });
    },
  });
}

export function useCreateAmenity() {
  const queryClient = useQueryClient();

  return useMutation<Amenity, unknown, { name: string; nameAr?: string }>({
    mutationFn: async ({ name, nameAr }) => {
      const supabase = getSupabaseClient();
      const { data, error } = await supabase
        .from('amenities')
        .insert({
          name: name.trim(),
          name_ar: nameAr?.trim() || null,
          icon_key: 'sparkle',
        })
        .select('*')
        .single();
      if (error) throw error;
      return data as Amenity;
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['halls'] });
    },
  });
}
