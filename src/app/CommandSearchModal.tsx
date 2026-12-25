import { useMemo, useState } from 'react';
import {
  Buildings,
  FileText,
  MagnifyingGlass,
  Users,
} from '@phosphor-icons/react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/features/auth/AuthContext';
import { getSupabaseClient } from '@/lib/supabase';
import type { AppLang, BookingWithBalance, Client, Hall } from '@/types/database';
import { BiDiText, Modal, MoneyAmount } from '@/components/ui';
import { getLocalizedField } from '@/utils/i18nHelpers';

export interface CommandSearchModalProps {
  open: boolean;
  onClose: () => void;
}

interface SearchIndexData {
  clients: Client[];
  bookings: BookingWithBalance[];
  halls: Hall[];
}

export function CommandSearchModal({ open, onClose }: CommandSearchModalProps) {
  const { t, i18n } = useTranslation('common');
  const lang: AppLang = i18n.language === 'ar' ? 'ar' : 'fr';
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  const indexQuery = useQuery<SearchIndexData>({
    queryKey: ['commandSearchIndex'],
    enabled: open && isAuthenticated,
    staleTime: 30_000,
    queryFn: async () => {
      const supabase = getSupabaseClient();
      const [clientsRes, bookingsRes, hallsRes] = await Promise.all([
        supabase.from('clients').select('*').order('full_name', { ascending: true }).limit(200),
        supabase
          .from('bookings_with_balance')
          .select('*')
          .order('event_date', { ascending: false })
          .limit(200),
        supabase.from('halls').select('*').order('sort_order', { ascending: true }),
      ]);
      if (clientsRes.error) throw clientsRes.error;
      if (bookingsRes.error) throw bookingsRes.error;
      if (hallsRes.error) throw hallsRes.error;
      return {
        clients: (clientsRes.data ?? []) as Client[],
        bookings: (bookingsRes.data ?? []) as BookingWithBalance[],
        halls: (hallsRes.data ?? []) as Hall[],
      };
    },
  });

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const data = indexQuery.data;
    if (!data || !q) return { clients: [], bookings: [], halls: [] };

    const clientMap = new Map<string, Client>(data.clients.map((c) => [c.id, c]));

    const clients = data.clients
      .filter(
        (c) =>
          c.full_name.toLowerCase().includes(q) ||
          c.phone.toLowerCase().includes(q) ||
          (c.secondary_phone ?? '').toLowerCase().includes(q) ||
          (c.cin ?? '').toLowerCase().includes(q)
      )
      .slice(0, 5);

    const bookings = data.bookings
      .filter((b) => {
        const clientName = clientMap.get(b.client_id)?.full_name ?? '';
        const clientPhone = clientMap.get(b.client_id)?.phone ?? '';
        return (
          b.reference_code.toLowerCase().includes(q) ||
          clientName.toLowerCase().includes(q) ||
          clientPhone.toLowerCase().includes(q)
        );
      })
      .slice(0, 5)
      .map((b) => ({
        booking: b,
        clientName: clientMap.get(b.client_id)?.full_name ?? '—',
      }));

    const halls = data.halls
      .filter(
        (h) =>
          h.name.toLowerCase().includes(q) ||
          (h.name_ar ?? '').toLowerCase().includes(q)
      )
      .slice(0, 5);

    return { clients, bookings, halls };
  }, [indexQuery.data, query]);

  const totalResults =
    results.clients.length + results.bookings.length + results.halls.length;

  const go = (to: string) => {
    setQuery('');
    onClose();
    navigate(to);
  };

  return (
    <Modal open={open} onClose={onClose} size="md" title={t('commandSearch.title')}>
      <div className="flex flex-col gap-md">
        <div className="relative">
          <MagnifyingGlass
            size={18}
            weight="regular"
            aria-hidden="true"
            className="text-text-muted absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none"
          />
          <input
            type="search"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('commandSearch.placeholder')}
            aria-label={t('commandSearch.placeholder')}
            className="w-full min-h-11 ps-10 pe-3 py-2 rounded-sm border border-border-default bg-surface text-text-primary text-sm focus:border-accent-gold focus:outline-none focus:ring-2 focus:ring-accent-gold"
          />
        </div>

        {!query.trim() ? (
          <p className="text-xs text-text-muted py-md text-center">
            {t('commandSearch.emptyPrompt')}
          </p>
        ) : totalResults === 0 ? (
          <p className="text-xs text-text-muted py-md text-center">
            {indexQuery.isLoading ? t('actions.loading') : t('commandSearch.noResults')}
          </p>
        ) : (
          <div className="flex flex-col gap-md">
            {results.bookings.length > 0 && (
              <div className="flex flex-col gap-xs">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-text-muted px-xs">
                  {t('commandSearch.groupContracts')}
                </span>
                {results.bookings.map(({ booking, clientName }) => (
                  <button
                    key={booking.id}
                    type="button"
                    onClick={() => go(`/bookings?contract=${booking.id}`)}
                    className="w-full flex items-center justify-between gap-sm px-sm py-sm rounded-sm hover:bg-muted text-start cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold"
                  >
                    <span className="flex items-center gap-sm min-w-0">
                      <FileText size={16} weight="regular" aria-hidden="true" className="text-accent-gold shrink-0" />
                      <span className="text-xs font-semibold text-text-primary truncate">
                        <BiDiText>{booking.reference_code}</BiDiText> · {clientName}
                      </span>
                    </span>
                    <MoneyAmount millimes={booking.total_price_millimes} compact className="text-xs font-semibold text-text-secondary shrink-0" />
                  </button>
                ))}
              </div>
            )}

            {results.clients.length > 0 && (
              <div className="flex flex-col gap-xs">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-text-muted px-xs">
                  {t('commandSearch.groupClients')}
                </span>
                {results.clients.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => go(`/clients?client=${c.id}`)}
                    className="w-full flex items-center justify-between gap-sm px-sm py-sm rounded-sm hover:bg-muted text-start cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold"
                  >
                    <span className="flex items-center gap-sm min-w-0">
                      <Users size={16} weight="regular" aria-hidden="true" className="text-accent-navy shrink-0" />
                      <span className="text-xs font-semibold text-text-primary truncate">
                        {c.full_name}
                      </span>
                    </span>
                    <BiDiText className="text-xs text-text-muted shrink-0">{c.phone}</BiDiText>
                  </button>
                ))}
              </div>
            )}

            {results.halls.length > 0 && (
              <div className="flex flex-col gap-xs">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-text-muted px-xs">
                  {t('commandSearch.groupHalls')}
                </span>
                {results.halls.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => go('/halls')}
                    className="w-full flex items-center justify-between gap-sm px-sm py-sm rounded-sm hover:bg-muted text-start cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold"
                  >
                    <span className="flex items-center gap-sm min-w-0">
                      <Buildings size={16} weight="regular" aria-hidden="true" className="text-hall-emerald shrink-0" />
                      <span className="text-xs font-semibold text-text-primary truncate">
                        {getLocalizedField(h.name, h.name_ar, lang)}
                      </span>
                    </span>
                    <span
                      aria-hidden="true"
                      className="w-2.5 h-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: h.color_hex }}
                    />
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
}
