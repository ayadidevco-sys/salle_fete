import { useState } from 'react';
import {
  CalendarBlank,
  CheckCircle,
  IdentificationCard,
  MapPin,
  Money,
  PencilSimple,
  Phone,
  Printer,
  Receipt,
  Trash,
  Users,
  XCircle,
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import type { AppLang, VenueSettings } from '@/types/database';
import {
  Badge,
  BiDiText,
  Button,
  ConfirmDialog,
  Drawer,
  MoneyAmount,
  useToast,
} from '@/components/ui';
import { ContractPrintModal } from '@/components/print';
import { PaymentFormModal } from '@/features/payments/components/PaymentFormModal';
import { ReceiptPreviewModal } from '@/features/payments/components/ReceiptPreviewModal';
import type { EnrichedPayment } from '@/features/payments/usePayments';
import { formatDateLocalized, getLocalizedField } from '@/utils/i18nHelpers';
import {
  useBookingDetailData,
  useDeleteBooking,
  useUpdateBookingStatus,
  type EnrichedBooking,
} from '../useBookings';
import { getBookingStatusBadgeProps } from './BookingsTable';

export interface BookingDetailDrawerProps {
  booking: EnrichedBooking | null;
  venueSettings: VenueSettings | null;
  onClose: () => void;
  onEdit: (booking: EnrichedBooking) => void;
  onPrintA4?: (booking: EnrichedBooking) => void;
  canEdit: boolean;
  isAdmin: boolean;
}

export function BookingDetailDrawer({
  booking,
  venueSettings,
  onClose,
  onEdit,
  onPrintA4,
  canEdit,
  isAdmin,
}: BookingDetailDrawerProps) {
  const { t, i18n } = useTranslation(['bookings', 'common', 'payments', 'print']);
  const lang: AppLang = i18n.language === 'ar' ? 'ar' : 'fr';
  const { showToast } = useToast();

  const [confirmMode, setConfirmMode] = useState<'cancel' | 'delete' | null>(null);
  const [printOpen, setPrintOpen] = useState(false);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [receiptPayment, setReceiptPayment] = useState<EnrichedPayment | null>(null);

  const detailQuery = useBookingDetailData(booking?.id ?? null);
  const updateStatus = useUpdateBookingStatus();
  const deleteBooking = useDeleteBooking();

  if (!booking) return null;

  const { variant, icon: StatusIcon } = getBookingStatusBadgeProps(booking.status);
  const extras = detailQuery.data?.extras ?? [];
  const payments = detailQuery.data?.payments ?? [];

  const percentPaid =
    booking.total_price_millimes > 0
      ? Math.min(100, Math.round((booking.total_paid_millimes / booking.total_price_millimes) * 100))
      : 0;

  const handleConfirmAction = async () => {
    try {
      if (confirmMode === 'cancel') {
        await updateStatus.mutateAsync({ id: booking.id, status: 'CANCELLED' });
        showToast(t('bookings:toasts.cancelled'), 'success');
        setConfirmMode(null);
        onClose();
      } else if (confirmMode === 'delete') {
        await deleteBooking.mutateAsync(booking.id);
        showToast(t('bookings:toasts.deleted'), 'success');
        setConfirmMode(null);
        onClose();
      }
    } catch {
      showToast(t('common:errors.fkRestricted'), 'danger');
      setConfirmMode(null);
    }
  };

  return (
    <>
      <Drawer
        open={Boolean(booking)}
        onClose={onClose}
        size="xl"
        title={booking.client?.full_name ?? '—'}
        subtitle={booking.reference_code}
        headerBadge={
          <Badge variant={variant}>
            <StatusIcon size={13} weight="fill" aria-hidden="true" />
            <span>{t(`common:bookingStatuses.${booking.status}`)}</span>
          </Badge>
        }
        footer={
          <div className="flex flex-wrap items-center justify-between gap-sm w-full">
            <div className="flex flex-wrap items-center gap-xs">
              {canEdit && booking.status === 'PENDING' && (
                <Button
                  variant="secondary"
                  size="sm"
                  startIcon={<CheckCircle size={15} weight="regular" aria-hidden="true" />}
                  onClick={() =>
                    void updateStatus
                      .mutateAsync({ id: booking.id, status: 'CONFIRMED' })
                      .then(() => showToast(t('bookings:toasts.updated', { ref: booking.reference_code }), 'success'))
                  }
                >
                  {t('bookings:detail.confirmBooking')}
                </Button>
              )}
              {canEdit && booking.status !== 'CANCELLED' && (
                <Button
                  variant="secondary"
                  size="sm"
                  startIcon={<XCircle size={15} weight="regular" aria-hidden="true" />}
                  onClick={() => setConfirmMode('cancel')}
                >
                  {t('bookings:detail.cancelBooking')}
                </Button>
              )}
              {isAdmin && (
                <Button
                  variant="ghost"
                  size="sm"
                  startIcon={<Trash size={15} weight="regular" aria-hidden="true" className="text-danger" />}
                  className="text-danger hover:bg-danger-soft"
                  onClick={() => setConfirmMode('delete')}
                >
                  {t('bookings:detail.deleteBooking')}
                </Button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-xs">
              {canEdit &&
                (isAdmin ||
                  (booking.status !== 'COMPLETED' && booking.status !== 'CANCELLED')) && (
                <Button
                  variant="secondary"
                  size="sm"
                  startIcon={<PencilSimple size={15} weight="regular" aria-hidden="true" />}
                  onClick={() => onEdit(booking)}
                >
                  {t('common:actions.edit')}
                </Button>
              )}
              {canEdit &&
                (booking.status === 'PENDING' || booking.status === 'CONFIRMED') && (
                <Button
                  variant="secondary"
                  size="sm"
                  startIcon={<Money size={15} weight="regular" aria-hidden="true" />}
                  onClick={() => setPaymentModalOpen(true)}
                >
                  {t('bookings:detail.recordPayment')}
                </Button>
              )}
              <Button
                variant="primary"
                size="sm"
                startIcon={<Printer size={15} weight="regular" aria-hidden="true" />}
                onClick={() => (onPrintA4 ? onPrintA4(booking) : setPrintOpen(true))}
              >
                {t('bookings:detail.printA4')}
              </Button>
            </div>
          </div>
        }
      >
        <div className="flex flex-col gap-lg">
          {/* 4 Metric Tiles */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-sm">
            <div className="bg-canvas border border-border-default rounded-sm p-md">
              <span className="text-xs font-semibold text-text-muted flex items-center gap-1">
                <CalendarBlank size={14} weight="regular" aria-hidden="true" />
                {t('bookings:detail.dateSlot')}
              </span>
              <p className="text-sm font-semibold text-text-primary mt-1">
                {formatDateLocalized(booking.event_date, lang)}
              </p>
              <span className="text-xs text-text-secondary">
                {t(`common:timeSlots.${booking.time_slot}`)}
              </span>
            </div>

            <div className="bg-canvas border border-border-default rounded-sm p-md">
              <span className="text-xs font-semibold text-text-muted flex items-center gap-1">
                <Users size={14} weight="regular" aria-hidden="true" />
                {t('bookings:detail.hallGuests')}
              </span>
              <p className="text-sm font-semibold text-text-primary mt-1 flex items-center gap-xs">
                <span
                  aria-hidden="true"
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: booking.hall?.color_hex ?? 'var(--color-hall-brass)' }}
                />
                <span className="truncate">
                  {booking.hall ? getLocalizedField(booking.hall.name, booking.hall.name_ar, lang) : '—'}
                </span>
              </p>
              <span className="text-xs text-text-secondary">
                {booking.guest_count} · {t(`common:eventTypes.${booking.event_type}`)}
              </span>
            </div>

            <div className="bg-canvas border border-border-default rounded-sm p-md">
              <span className="text-xs font-semibold text-text-muted">
                {t('bookings:detail.netTotal')}
              </span>
              <div className="mt-1">
                <MoneyAmount
                  millimes={booking.total_price_millimes}
                  compact
                  className="text-base font-bold text-text-primary"
                />
              </div>
              {booking.discount_millimes > 0 && (
                <div className="mt-1 flex flex-wrap items-center gap-1 text-xs text-success font-medium">
                  <span>{t('bookings:detail.discountLine')}</span>
                  <MoneyAmount
                    millimes={booking.discount_millimes}
                    compact
                    prefix="-"
                    className="text-xs text-success font-semibold"
                  />
                </div>
              )}
            </div>

            <div className="bg-canvas border border-border-default rounded-sm p-md">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-text-muted">{t('bookings:detail.balanceDue')}</span>
                <span className="text-success font-mono">{percentPaid}%</span>
              </div>
              <div className="mt-1">
                <MoneyAmount
                  millimes={booking.balance_due_millimes}
                  compact
                  className={
                    booking.balance_due_millimes > 0 ? 'text-base font-bold text-warning' : 'text-base font-bold text-success'
                  }
                />
              </div>
              <div className="mt-2 h-1.5 w-full bg-muted rounded-full overflow-hidden">
                <div className="h-full rounded-full bg-success" style={{ width: `${percentPaid}%` }} />
              </div>
            </div>
          </div>

          {/* Two-column Split */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-md items-start">
            {/* Left 7 cols */}
            <div className="xl:col-span-7 min-w-0 flex flex-col gap-md">
              {/* Client Card */}
              <div className="bg-surface border border-border-default rounded-md p-md space-y-sm">
                <div className="flex items-center justify-between gap-sm">
                  <h3 className="text-sm font-semibold text-text-primary">
                    {t('bookings:detail.clientProfile')}
                  </h3>
                  {booking.client?.cin && (
                    <Badge variant="neutral">
                      <IdentificationCard size={14} weight="regular" aria-hidden="true" />
                      <BiDiText>{booking.client.cin}</BiDiText>
                    </Badge>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-sm text-sm">
                  <div>
                    <span className="text-xs text-text-muted block">{t('bookings:table.client')}</span>
                    <p className="font-semibold text-text-primary mt-0.5">{booking.client?.full_name ?? '—'}</p>
                  </div>
                  <div>
                    <span className="text-xs text-text-muted block">{t('bookings:detail.phones')}</span>
                    <div className="flex flex-col gap-0.5 mt-0.5">
                      {booking.client?.phone && (
                        <span className="inline-flex items-center gap-1.5 text-xs text-text-primary">
                          <Phone size={13} weight="regular" aria-hidden="true" className="text-text-muted shrink-0" />
                          <BiDiText>{booking.client.phone}</BiDiText>
                        </span>
                      )}
                      {booking.client?.secondary_phone && (
                        <span className="inline-flex items-center gap-1.5 text-xs text-text-muted ps-[19px]">
                          <BiDiText>{booking.client.secondary_phone}</BiDiText>
                        </span>
                      )}
                    </div>
                  </div>
                  {booking.client?.address && (
                    <div className="sm:col-span-2 flex items-start gap-1 text-xs text-text-secondary">
                      <MapPin size={14} weight="regular" aria-hidden="true" className="shrink-0 mt-0.5 text-text-muted" />
                      <span>{booking.client.address}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Pricing & Extras Table */}
              <div className="bg-surface border border-border-default rounded-md overflow-hidden">
                <div className="px-md py-3 bg-muted border-b border-border-subtle">
                  <h3 className="text-sm font-semibold text-text-primary">
                    {t('bookings:detail.pricingDetails')}
                  </h3>
                </div>
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-border-subtle text-text-muted uppercase tracking-wider">
                      <th className="py-2.5 px-md text-start font-semibold">
                        {t('bookings:detail.designation')}
                      </th>
                      <th className="py-2.5 px-md text-end font-semibold">
                        {t('bookings:detail.amount')}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border-subtle">
                    <tr>
                      <td className="py-2.5 px-md text-text-primary">
                        {t('bookings:detail.baseHallLine', {
                          hall: booking.hall
                            ? getLocalizedField(booking.hall.name, booking.hall.name_ar, lang)
                            : '—',
                          slot: t(`common:timeSlots.${booking.time_slot}`),
                          tier: t(`common:rateTiers.${booking.applied_tier}`),
                        })}
                      </td>
                      <td className="py-2.5 px-md text-end">
                        <MoneyAmount millimes={booking.base_price_millimes} compact className="font-semibold text-text-primary" />
                      </td>
                    </tr>
                    {extras.map((extra) => (
                      <tr key={extra.id}>
                        <td className="py-2.5 px-md text-text-secondary">
                          {extra.label} × {extra.quantity}
                        </td>
                        <td className="py-2.5 px-md text-end">
                          <MoneyAmount
                            millimes={extra.quantity * extra.unit_price_millimes}
                            compact
                            className="font-semibold text-text-primary"
                          />
                        </td>
                      </tr>
                    ))}
                    {booking.discount_millimes > 0 && (
                      <tr>
                        <td className="py-2.5 px-md text-success font-medium">
                          {t('bookings:detail.discountLine')}
                          {booking.discount_reason ? ` (${booking.discount_reason})` : ''}
                        </td>
                        <td className="py-2.5 px-md text-end">
                          <MoneyAmount
                            millimes={booking.discount_millimes}
                            compact
                            prefix="- "
                            className="font-semibold text-success"
                          />
                        </td>
                      </tr>
                    )}
                    <tr className="bg-muted/60 font-bold text-sm">
                      <td className="py-3 px-md text-text-primary">{t('bookings:detail.netTotal')}</td>
                      <td className="py-3 px-md text-end">
                        <MoneyAmount millimes={booking.total_price_millimes} compact className="text-text-primary" />
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Payments History */}
              <div className="bg-surface border border-border-default rounded-md overflow-hidden">
                <div className="px-md py-3 bg-muted border-b border-border-subtle flex items-center justify-between gap-sm">
                  <h3 className="text-sm font-semibold text-text-primary">
                    {t('bookings:detail.paymentsTitle')}
                  </h3>
                </div>
                {payments.length === 0 ? (
                  <p className="text-xs text-text-muted p-md">{t('bookings:detail.noPayments')}</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-border-subtle text-text-muted uppercase tracking-wider">
                          <th className="py-2.5 px-3 text-start font-semibold whitespace-nowrap">{t('bookings:detail.receiptCol')}</th>
                          <th className="py-2.5 px-2.5 text-start font-semibold whitespace-nowrap">{t('bookings:detail.dateCol')}</th>
                          <th className="py-2.5 px-2.5 text-start font-semibold whitespace-nowrap">{t('bookings:detail.methodCol')}</th>
                          <th className="py-2.5 px-2.5 text-end font-semibold whitespace-nowrap">{t('bookings:detail.amount')}</th>
                          <th className="py-2.5 px-3 text-end font-semibold whitespace-nowrap" />
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border-subtle">
                        {payments.map((p) => (
                          <tr key={p.id}>
                            <td className="py-2.5 px-3 whitespace-nowrap">
                              <BiDiText className="font-semibold text-text-primary">{p.receipt_number}</BiDiText>
                            </td>
                            <td className="py-2.5 px-2.5 font-mono text-text-muted whitespace-nowrap">
                              {formatDateLocalized(p.payment_date, lang, { short: true })}
                            </td>
                            <td className="py-2.5 px-2.5 whitespace-nowrap">
                              <Badge
                                variant={
                                  p.tx_type === 'REFUND' || p.check_status === 'BOUNCED'
                                    ? 'danger'
                                    : p.check_status === 'PENDING'
                                      ? 'warning'
                                      : 'success'
                                }
                              >
                                {t(`common:paymentMethods.${p.method}`)}
                                {p.check_status ? ` · ${t(`common:checkStatuses.${p.check_status}`)}` : ''}
                              </Badge>
                            </td>
                            <td className="py-2.5 px-2.5 text-end whitespace-nowrap">
                              <MoneyAmount
                                millimes={p.amount_millimes}
                                prefix={p.tx_type === 'REFUND' ? '- ' : ''}
                                className={
                                  p.tx_type === 'REFUND'
                                    ? 'font-semibold text-danger'
                                    : 'font-semibold text-success'
                                }
                              />
                            </td>
                            <td className="py-2.5 px-3 text-end whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => setReceiptPayment({ ...p, booking })}
                                aria-label={t('payments:actions.viewReceipt')}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-sm border border-border-default bg-surface text-text-primary hover:bg-muted text-xs font-medium whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold"
                              >
                                <Receipt size={13} weight="regular" aria-hidden="true" />
                                <span>{t('payments:actions.viewReceipt')}</span>
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>

            {/* Right 5 cols: Compact Safe A4 Contract Preview */}
            <div className="xl:col-span-5 min-w-0">
              <div className="bg-surface border border-border-default rounded-md p-md shadow-[0_1px_2px_rgba(12,10,9,0.04)] flex flex-col gap-sm">
                <span className="text-[11px] font-semibold text-text-muted uppercase tracking-wider">
                  {t('bookings:detail.previewTitle')}
                </span>
                <div className="border border-border-subtle rounded-sm p-md bg-canvas flex flex-col gap-md text-xs">
                  <div className="flex flex-col items-center text-center gap-1 border-b border-border-subtle pb-sm">
                    <p className="font-display-bilingual text-lg font-bold text-text-primary leading-tight">
                      {venueSettings
                        ? getLocalizedField(venueSettings.name, venueSettings.name_ar, lang)
                        : 'Dar El Fête'}
                    </p>
                    {venueSettings && (
                      <p className="text-[11px] text-text-muted">
                        {getLocalizedField(venueSettings.address, venueSettings.address_ar, lang)}
                      </p>
                    )}
                    <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 text-[11px] font-mono text-text-muted mt-0.5">
                      {venueSettings?.phone && <BiDiText>{venueSettings.phone}</BiDiText>}
                      {venueSettings?.phone && venueSettings?.matricule_fiscal && (
                        <span aria-hidden="true">·</span>
                      )}
                      {venueSettings?.matricule_fiscal && (
                        <span className="whitespace-nowrap">
                          MF : <BiDiText>{venueSettings.matricule_fiscal}</BiDiText>
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="text-center">
                    <p className="font-display-bilingual text-sm font-bold text-text-primary tracking-wide">
                      {t('bookings:detail.contractDocHeading')}
                    </p>
                    <BiDiText className="text-[11px] text-text-muted mt-0.5">
                      {booking.reference_code}
                    </BiDiText>
                  </div>

                  <div className="grid grid-cols-2 gap-sm bg-surface border border-border-subtle rounded-sm p-sm">
                    <div className="min-w-0">
                      <span className="text-[10px] font-semibold text-text-muted uppercase block">
                        {t('bookings:detail.partyClient')}
                      </span>
                      <p className="font-semibold text-text-primary mt-0.5 break-words">
                        {booking.client?.full_name ?? '—'}
                      </p>
                      {booking.client?.cin && (
                        <BiDiText className="text-[11px] text-text-muted block">{booking.client.cin}</BiDiText>
                      )}
                    </div>
                    <div className="min-w-0">
                      <span className="text-[10px] font-semibold text-text-muted uppercase block">
                        {t('bookings:detail.partyEvent')}
                      </span>
                      <p className="font-semibold text-text-primary mt-0.5 break-words">
                        {booking.hall ? getLocalizedField(booking.hall.name, booking.hall.name_ar, lang) : '—'}
                      </p>
                      <p className="text-[11px] text-text-muted">
                        {formatDateLocalized(booking.event_date, lang, { short: true })} · {t(`common:timeSlots.${booking.time_slot}`)}
                      </p>
                    </div>
                  </div>

                  <div className="space-y-1.5 border-t border-border-subtle pt-sm">
                    <div className="flex items-baseline justify-between gap-sm font-semibold">
                      <span className="text-text-secondary">{t('bookings:detail.netTotal')}</span>
                      <MoneyAmount millimes={booking.total_price_millimes} compact />
                    </div>
                    <div className="flex items-baseline justify-between gap-sm text-success">
                      <span>{t('print:contract.totalPaid')}</span>
                      <MoneyAmount millimes={booking.total_paid_millimes} compact />
                    </div>
                    <div className="flex items-baseline justify-between gap-sm font-bold text-warning">
                      <span>{t('bookings:detail.balanceDue')}</span>
                      <MoneyAmount millimes={booking.balance_due_millimes} compact />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-sm pt-xs">
                    <div className="border border-dashed border-border-default rounded-sm p-sm h-14 text-[10px] text-text-muted">
                      {t('bookings:detail.signatureClient')}
                    </div>
                    <div className="border border-dashed border-border-default rounded-sm p-sm h-14 text-[10px] text-text-muted">
                      {t('bookings:detail.signatureVenue')}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </Drawer>

      <ConfirmDialog
        open={confirmMode !== null}
        onClose={() => setConfirmMode(null)}
        onConfirm={() => void handleConfirmAction()}
        isLoading={updateStatus.isPending || deleteBooking.isPending}
        title={
          confirmMode === 'cancel'
            ? t('bookings:detail.cancelTitle')
            : t('bookings:detail.deleteTitle')
        }
        description={
          confirmMode === 'cancel'
            ? t('bookings:detail.cancelDescription', {
                ref: booking.reference_code,
                name: booking.client?.full_name ?? '',
              })
            : t('bookings:detail.deleteDescription', { ref: booking.reference_code })
        }
      />

      <ContractPrintModal
        open={printOpen}
        onClose={() => setPrintOpen(false)}
        booking={booking}
        client={booking.client}
        hall={booking.hall}
        extras={extras}
        payments={payments}
        venueSettings={venueSettings}
      />

      <PaymentFormModal
        open={paymentModalOpen}
        onClose={() => setPaymentModalOpen(false)}
        bookings={[booking]}
        initialBookingId={booking.id}
        onRecorded={(inserted) => setReceiptPayment(inserted)}
      />

      <ReceiptPreviewModal
        payment={receiptPayment}
        venueSettings={venueSettings}
        bookingPayments={payments}
        onClose={() => setReceiptPayment(null)}
      />
    </>
  );
}
