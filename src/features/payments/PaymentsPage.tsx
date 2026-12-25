import { useMemo, useState } from 'react';
import { DownloadSimple, MagnifyingGlass, Plus } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import type { AppLang, CheckStatus } from '@/types/database';
import { useAuth } from '@/features/auth/AuthContext';
import { Button, Select, Skeleton, useToast } from '@/components/ui';
import { exportToCsv } from '@/utils/csv';
import { millimesToTnd } from '@/utils/currency';
import { formatMonthYear } from '@/utils/i18nHelpers';
import {
  usePaymentsWorkspace,
  useUpdateCheckStatus,
  type EnrichedPayment,
} from './usePayments';
import { PaymentKpiRow } from './components/PaymentKpiRow';
import { PaymentsLedgerTable } from './components/PaymentsLedgerTable';
import { ChequesTrackerTable } from './components/ChequesTrackerTable';
import { PaymentFormModal } from './components/PaymentFormModal';
import { ReceiptPreviewModal } from './components/ReceiptPreviewModal';

type LedgerTab = 'journal' | 'cheques' | 'refunds';

function buildRecentMonthOptions(): string[] {
  const options: string[] = [];
  const now = new Date();
  for (let offset = -6; offset <= 2; offset += 1) {
    const d = new Date(now.getFullYear(), now.getMonth() + offset, 1);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    options.push(`${y}-${m}`);
  }
  return options.reverse();
}

export function PaymentsPage() {
  const { t, i18n } = useTranslation(['payments', 'common']);
  const lang: AppLang = i18n.language === 'ar' ? 'ar' : 'fr';
  const { showToast } = useToast();
  const { profile } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const canRecord =
    profile?.app_role === 'admin' ||
    profile?.app_role === 'reception';
  const canUpdateCheques = profile?.app_role === 'admin';

  const currentMonthKey = useMemo(() => new Date().toISOString().slice(0, 7), []);
  const monthOptions = useMemo(() => buildRecentMonthOptions(), []);

  const [selectedMonthKey, setSelectedMonthKey] = useState<string>('all');
  const [activeTab, setActiveTab] = useState<LedgerTab>(() => {
    const tabParam = searchParams.get('tab');
    return tabParam === 'cheques' || tabParam === 'refunds' ? tabParam : 'journal';
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [methodFilter, setMethodFilter] = useState('all');
  const [chequeStatusFilter, setChequeStatusFilter] = useState('all');
  const [previewPayment, setPreviewPayment] = useState<EnrichedPayment | null>(null);
  const [updatingChequeId, setUpdatingChequeId] = useState<string | null>(null);

  const actionParam = searchParams.get('action');
  const bookingParam = searchParams.get('booking') ?? undefined;
  const isModalOpen = actionParam === 'new' && canRecord;

  const workspaceQuery = usePaymentsWorkspace();
  const updateCheckStatus = useUpdateCheckStatus();

  const allPayments = workspaceQuery.data?.payments ?? [];
  const bookings = workspaceQuery.data?.bookings ?? [];
  const venueSettings = workspaceQuery.data?.venueSettings ?? null;

  const periodPayments = useMemo(() => {
    if (selectedMonthKey === 'all') return allPayments;
    return allPayments.filter((p) => p.payment_date.startsWith(selectedMonthKey));
  }, [allPayments, selectedMonthKey]);

  const filteredPayments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return periodPayments.filter((p) => {
      if (activeTab === 'cheques' && p.method !== 'CHECK') return false;
      if (activeTab === 'refunds' && p.tx_type !== 'REFUND') return false;
      if (methodFilter !== 'all' && p.method !== methodFilter) return false;
      if (chequeStatusFilter !== 'all' && p.check_status !== chequeStatusFilter) return false;
      if (!q) return true;
      return (
        p.receipt_number.toLowerCase().includes(q) ||
        (p.booking?.reference_code ?? '').toLowerCase().includes(q) ||
        (p.booking?.client?.full_name ?? '').toLowerCase().includes(q) ||
        (p.check_number ?? '').toLowerCase().includes(q) ||
        (p.bank_name ?? '').toLowerCase().includes(q) ||
        (p.notes ?? '').toLowerCase().includes(q)
      );
    });
  }, [periodPayments, activeTab, methodFilter, chequeStatusFilter, searchQuery]);

  const openNewPaymentModal = () => {
    const next = new URLSearchParams(searchParams);
    next.set('action', 'new');
    setSearchParams(next, { replace: true });
  };

  const closeNewPaymentModal = () => {
    const next = new URLSearchParams(searchParams);
    next.delete('action');
    next.delete('booking');
    setSearchParams(next, { replace: true });
  };

  const handleTabChange = (tab: LedgerTab) => {
    setActiveTab(tab);
    const next = new URLSearchParams(searchParams);
    if (tab === 'journal') next.delete('tab');
    else next.set('tab', tab);
    setSearchParams(next, { replace: true });
  };

  const handleUpdateChequeStatus = async (payment: EnrichedPayment, nextStatus: CheckStatus) => {
    setUpdatingChequeId(payment.id);
    try {
      await updateCheckStatus.mutateAsync({
        paymentId: payment.id,
        bookingId: payment.booking_id,
        receiptNumber: payment.receipt_number,
        nextStatus,
      });
      showToast(t('payments:toasts.chequeUpdated', { ref: payment.receipt_number }), 'success');
    } catch {
      showToast(t('common:errors.generic'), 'danger');
    } finally {
      setUpdatingChequeId(null);
    }
  };

  const handleExportCsv = () => {
    const headers = [
      t('payments:table.receipt'),
      t('payments:table.date'),
      t('payments:table.clientContract'),
      t('payments:table.type'),
      t('payments:table.method'),
      t('payments:table.bankRef'),
      t('payments:table.dueDate'),
      t('payments:table.chequeStatus'),
      t('payments:table.amount'),
    ];
    const rows = filteredPayments.map((p) => [
      p.receipt_number,
      p.payment_date,
      `${p.booking?.client?.full_name ?? ''} (${p.booking?.reference_code ?? ''})`.trim(),
      p.tx_type,
      p.method,
      p.method === 'CHECK' ? `${p.bank_name ?? ''} ${p.check_number ?? ''}`.trim() : '',
      p.check_due_date ?? '',
      p.check_status ?? 'CLEARED',
      (p.tx_type === 'REFUND' ? -1 : 1) * millimesToTnd(p.amount_millimes),
    ]);
    exportToCsv(
      `${t('payments:csv.filename')}-${selectedMonthKey}.csv`,
      headers,
      rows
    );
    showToast(t('payments:toasts.csvExported'), 'success');
  };

  return (
    <div className="flex flex-col gap-lg">
      {/* Page Header & Actions */}
      <div className="flex flex-wrap items-center justify-between gap-sm">
        <h1 className="text-[22px] leading-[1.3] font-semibold text-text-primary">
          {t('payments:title')}
        </h1>

        <div className="flex flex-wrap items-center gap-sm">
          <div className="min-w-[160px]">
            <Select
              aria-label={t('payments:periods.monthLabel')}
              value={selectedMonthKey}
              onChange={(e) => setSelectedMonthKey(e.target.value)}
              options={[
                { value: 'all', label: t('payments:periods.all') },
                ...monthOptions.map((mk) => {
                  const [yStr, mStr] = mk.split('-');
                  return {
                    value: mk,
                    label: formatMonthYear(Number(yStr), Number(mStr), lang),
                  };
                }),
              ]}
            />
          </div>

          <Button
            variant="secondary"
            startIcon={<DownloadSimple size={16} weight="regular" aria-hidden="true" />}
            onClick={handleExportCsv}
            disabled={filteredPayments.length === 0}
          >
            {t('payments:actions.exportCsv')}
          </Button>

          {canRecord && (
            <Button
              variant="primary"
              startIcon={<Plus size={16} weight="regular" aria-hidden="true" />}
              onClick={openNewPaymentModal}
            >
              {t('payments:actions.recordPayment')}
            </Button>
          )}
        </div>
      </div>

      {/* KPI Summary Row */}
      {workspaceQuery.isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-md">
          <Skeleton className="h-[108px] w-full rounded-md" />
          <Skeleton className="h-[108px] w-full rounded-md" />
          <Skeleton className="h-[108px] w-full rounded-md" />
          <Skeleton className="h-[108px] w-full rounded-md" />
        </div>
      ) : (
        <PaymentKpiRow
          payments={periodPayments}
          selectedMonthKey={selectedMonthKey === 'all' ? currentMonthKey : selectedMonthKey}
        />
      )}

      {/* Tabs & Filter Strip */}
      <section className="bg-surface border border-border-default rounded-md p-md shadow-[0_1px_2px_rgba(12,10,9,0.04)] flex flex-col gap-md">
        <div
          role="tablist"
          aria-label={t('payments:title')}
          className="flex flex-wrap items-center gap-xs border-b border-border-subtle pb-md"
        >
          {(['journal', 'cheques', 'refunds'] as LedgerTab[]).map((tab) => {
            const active = activeTab === tab;
            return (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => handleTabChange(tab)}
                className={[
                  'inline-flex items-center gap-xs px-md py-xs min-h-10 rounded-full text-xs font-semibold whitespace-nowrap cursor-pointer',
                  'transition-colors duration-150 ease-out motion-reduce:transition-none',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold',
                  active
                    ? 'bg-primary text-on-primary'
                    : 'bg-muted text-text-secondary border border-border-default hover:text-text-primary',
                ].join(' ')}
              >
                {t(`payments:tabs.${tab}`)}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-sm items-center">
          <div className="md:col-span-6 relative">
            <MagnifyingGlass
              size={16}
              weight="regular"
              aria-hidden="true"
              className="text-text-muted absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('payments:filters.searchPlaceholder')}
              aria-label={t('payments:filters.searchPlaceholder')}
              className="w-full ps-9 pe-3 py-xs min-h-10 rounded-sm border border-border-default bg-surface text-text-primary text-sm focus:border-accent-gold focus:outline-none focus:ring-1 focus:ring-accent-gold"
            />
          </div>

          <div className="md:col-span-3">
            <Select
              aria-label={t('payments:filters.methodAria')}
              value={methodFilter}
              onChange={(e) => setMethodFilter(e.target.value)}
              options={[
                { value: 'all', label: t('payments:filters.allMethods') },
                { value: 'CASH', label: t('common:paymentMethods.CASH') },
                { value: 'CHECK', label: t('common:paymentMethods.CHECK') },
                { value: 'TRANSFER', label: t('common:paymentMethods.TRANSFER') },
                { value: 'CARD', label: t('common:paymentMethods.CARD') },
              ]}
            />
          </div>

          <div className="md:col-span-3">
            <Select
              aria-label={t('payments:filters.chequeStatusAria')}
              value={chequeStatusFilter}
              onChange={(e) => setChequeStatusFilter(e.target.value)}
              options={[
                { value: 'all', label: t('payments:filters.allChequeStatuses') },
                { value: 'CLEARED', label: t('common:checkStatuses.CLEARED') },
                { value: 'PENDING', label: t('common:checkStatuses.PENDING') },
                { value: 'BOUNCED', label: t('common:checkStatuses.BOUNCED') },
              ]}
            />
          </div>
        </div>
      </section>

      {/* Ledger / Cheques Table */}
      {workspaceQuery.isLoading ? (
        <Skeleton className="h-[320px] w-full rounded-md" />
      ) : activeTab === 'cheques' ? (
        <ChequesTrackerTable
          cheques={filteredPayments}
          canUpdateStatus={canUpdateCheques}
          isUpdatingId={updatingChequeId}
          onUpdateStatus={(p, nextStatus) => void handleUpdateChequeStatus(p, nextStatus)}
          onViewReceipt={setPreviewPayment}
        />
      ) : (
        <PaymentsLedgerTable
          payments={filteredPayments}
          onViewReceipt={setPreviewPayment}
          emptyVariant={activeTab === 'refunds' ? 'refunds' : 'journal'}
        />
      )}

      {/* Record Payment / Refund Modal */}
      <PaymentFormModal
        open={isModalOpen}
        onClose={closeNewPaymentModal}
        bookings={bookings}
        initialBookingId={bookingParam}
        onRecorded={(inserted) => setPreviewPayment(inserted)}
      />

      {/* Official Receipt Preview Modal */}
      <ReceiptPreviewModal
        payment={previewPayment}
        venueSettings={venueSettings}
        bookingPayments={allPayments}
        onClose={() => setPreviewPayment(null)}
      />
    </div>
  );
}
