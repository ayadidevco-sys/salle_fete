import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/features/auth/AuthContext';
import type { AppLang, TimeSlot } from '@/types/database';
import { EmptyState, Skeleton } from '@/components/ui';
import { exportToCsv } from '@/utils/csv';
import { formatMillimes } from '@/utils/currency';
import { getLocalizedField } from '@/utils/i18nHelpers';
import {
  useBookingDetailData,
  useBookingsWorkspace,
  type EnrichedBooking,
} from './useBookings';
import { BookingFilters, type BookingTabKey } from './components/BookingFilters';
import { BookingsTable } from './components/BookingsTable';
import { BookingFormModal } from './components/BookingFormModal';
import { BookingDetailDrawer } from './components/BookingDetailDrawer';

const PAGE_SIZE = 10;

export function BookingsPage() {
  const { t, i18n } = useTranslation(['bookings', 'common']);
  const lang: AppLang = i18n.language === 'ar' ? 'ar' : 'fr';
  const { appRole } = useAuth();
  const canEdit = appRole === 'admin' || appRole === 'reception';
  const isAdmin = appRole === 'admin';

  const [searchParams, setSearchParams] = useSearchParams();
  const { data, isLoading, isError } = useBookingsWorkspace();

  const [activeTab, setActiveTab] = useState<BookingTabKey>('all');
  const [search, setSearch] = useState('');
  const [hallFilter, setHallFilter] = useState('all');
  const [eventFilter, setEventFilter] = useState('all');
  const [monthFilter, setMonthFilter] = useState('all');
  const [page, setPage] = useState(1);

  const bookings = data?.bookings ?? [];
  const halls = data?.halls ?? [];
  const rateCards = data?.rateCards ?? [];
  const clients = data?.clients ?? [];
  const seasons = data?.seasons ?? [];
  const holidays = data?.holidays ?? [];
  const venueSettings = data?.venueSettings ?? null;

  // URL-synced overlays (single-page modal / drawer pattern)
  const actionParam = searchParams.get('action');
  const editId = searchParams.get('edit');
  const contractId = searchParams.get('contract');

  const isCreateOpen = actionParam === 'new' && canEdit;
  const editingBooking = editId ? bookings.find((b) => b.id === editId) ?? null : null;
  const canEditTarget =
    editingBooking &&
    (isAdmin || (editingBooking.status !== 'COMPLETED' && editingBooking.status !== 'CANCELLED'));
  const detailBooking = contractId ? bookings.find((b) => b.id === contractId) ?? null : null;
  const isFormOpen = isCreateOpen || Boolean(canEditTarget && canEdit);

  const editingDetailQuery = useBookingDetailData(editingBooking?.id ?? null);

  const availableMonths = useMemo(() => {
    const set = new Set<string>();
    for (const b of bookings) set.add(b.event_date.slice(0, 7));
    return [...set].sort().reverse();
  }, [bookings]);

  const counts = useMemo<Record<BookingTabKey, number>>(
    () => ({
      all: bookings.length,
      confirmed: bookings.filter((b) => b.status === 'CONFIRMED').length,
      pending: bookings.filter((b) => b.status === 'PENDING' || b.status === 'DRAFT').length,
      unpaid: bookings.filter((b) => b.status !== 'CANCELLED' && b.balance_due_millimes > 0).length,
      cancelled: bookings.filter((b) => b.status === 'CANCELLED').length,
    }),
    [bookings]
  );

  const filteredBookings = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bookings.filter((b) => {
      if (activeTab === 'confirmed' && b.status !== 'CONFIRMED') return false;
      if (activeTab === 'pending' && b.status !== 'PENDING' && b.status !== 'DRAFT') return false;
      if (activeTab === 'unpaid' && (b.status === 'CANCELLED' || b.balance_due_millimes <= 0)) {
        return false;
      }
      if (activeTab === 'cancelled' && b.status !== 'CANCELLED') return false;
      if (hallFilter !== 'all' && b.hall_id !== hallFilter) return false;
      if (eventFilter !== 'all' && b.event_type !== eventFilter) return false;
      if (monthFilter !== 'all' && !b.event_date.startsWith(monthFilter)) return false;

      if (q) {
        const hay = [
          b.reference_code,
          b.client?.full_name ?? '',
          b.client?.phone ?? '',
          b.client?.cin ?? '',
          b.hall?.name ?? '',
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [bookings, activeTab, search, hallFilter, eventFilter, monthFilter]);

  const pagedBookings = filteredBookings.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const clearOverlayParams = () => {
    const next = new URLSearchParams(searchParams);
    next.delete('action');
    next.delete('edit');
    next.delete('contract');
    next.delete('date');
    next.delete('hall');
    next.delete('slot');
    next.delete('client');
    setSearchParams(next, { replace: true });
  };

  const openCreate = () => {
    const next = new URLSearchParams(searchParams);
    next.delete('edit');
    next.delete('contract');
    next.set('action', 'new');
    setSearchParams(next, { replace: true });
  };

  const openEdit = (booking: EnrichedBooking) => {
    const next = new URLSearchParams(searchParams);
    next.delete('action');
    next.delete('contract');
    next.set('edit', booking.id);
    setSearchParams(next, { replace: true });
  };

  const openDetail = (booking: EnrichedBooking) => {
    const next = new URLSearchParams(searchParams);
    next.delete('action');
    next.delete('edit');
    next.set('contract', booking.id);
    setSearchParams(next, { replace: true });
  };

  const handleExportCsv = () => {
    exportToCsv(
      `contrats-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        'Référence',
        'Date',
        'Créneau',
        'Salle',
        'Client',
        'Téléphone',
        'CIN',
        'Total Net',
        'Payé',
        'Solde',
        'Statut',
      ],
      filteredBookings.map((b) => [
        b.reference_code,
        b.event_date,
        t(`common:timeSlots.${b.time_slot}`),
        b.hall ? getLocalizedField(b.hall.name, b.hall.name_ar, lang) : '',
        b.client?.full_name ?? '',
        b.client?.phone ?? '',
        b.client?.cin ?? '',
        formatMillimes(b.total_price_millimes, lang),
        formatMillimes(b.total_paid_millimes, lang),
        formatMillimes(b.balance_due_millimes, lang),
        t(`common:bookingStatuses.${b.status}`),
      ])
    );
  };

  const preselectedSlotRaw = searchParams.get('slot');
  const preselectedSlot: TimeSlot | undefined =
    preselectedSlotRaw === 'DAY' || preselectedSlotRaw === 'NIGHT' || preselectedSlotRaw === 'FULL_DAY'
      ? preselectedSlotRaw
      : undefined;

  return (
    <div className="flex flex-col gap-lg">
      <BookingFilters
        activeTab={activeTab}
        onTabChange={(tab) => {
          setActiveTab(tab);
          setPage(1);
        }}
        counts={counts}
        search={search}
        onSearchChange={(val) => {
          setSearch(val);
          setPage(1);
        }}
        hallFilter={hallFilter}
        onHallFilterChange={(val) => {
          setHallFilter(val);
          setPage(1);
        }}
        eventFilter={eventFilter}
        onEventFilterChange={(val) => {
          setEventFilter(val);
          setPage(1);
        }}
        monthFilter={monthFilter}
        onMonthFilterChange={(val) => {
          setMonthFilter(val);
          setPage(1);
        }}
        availableMonths={availableMonths}
        halls={halls}
        canCreate={canEdit}
        onExportCsv={handleExportCsv}
        onCreateNew={openCreate}
      />

      {isError && (
        <div className="bg-surface border border-danger-border rounded-md p-md">
          <EmptyState title={t('common:errors.generic')} />
        </div>
      )}

      {isLoading ? (
        <div className="flex flex-col gap-sm">
          <Skeleton className="h-12" />
          <Skeleton className="h-64" />
        </div>
      ) : (
        <BookingsTable
          bookings={pagedBookings}
          totalCount={filteredBookings.length}
          page={page}
          pageSize={PAGE_SIZE}
          onPageChange={setPage}
          canEdit={canEdit}
          isAdmin={isAdmin}
          onView={openDetail}
          onEdit={openEdit}
          onPrint={openDetail}
        />
      )}

      {/* Single-Page Create / Edit Modal (Bottom Sheet on Mobile) */}
      <BookingFormModal
        open={isFormOpen}
        onClose={clearOverlayParams}
        editingBooking={editingBooking}
        editingExtras={editingDetailQuery.data?.extras ?? []}
        preselectedDate={searchParams.get('date') ?? undefined}
        preselectedHallId={searchParams.get('hall') ?? undefined}
        preselectedSlot={preselectedSlot}
        preselectedClientId={searchParams.get('client') ?? undefined}
        halls={halls}
        rateCards={rateCards}
        clients={clients}
        bookings={bookings}
        seasons={seasons}
        holidays={holidays}
      />

      {/* Single-Page Detail & A4 Preview Slide-Over Drawer (Bottom Sheet on Mobile) */}
      <BookingDetailDrawer
        booking={detailBooking}
        venueSettings={venueSettings}
        onClose={clearOverlayParams}
        onEdit={openEdit}
        canEdit={canEdit}
        isAdmin={isAdmin}
      />
    </div>
  );
}
