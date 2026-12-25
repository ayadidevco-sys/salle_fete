import {
  CaretLeft,
  CaretRight,
  CheckCircle,
  Clock,
  Eye,
  FileDashed,
  PencilSimple,
  Printer,
  XCircle,
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import type { AppLang, BookingStatus } from '@/types/database';
import type { EnrichedBooking } from '../useBookings';
import { Badge, BiDiText, EmptyState, MoneyAmount, type BadgeVariant } from '@/components/ui';
import { formatDateLocalized, getLocalizedField } from '@/utils/i18nHelpers';
import { formatMillimes } from '@/utils/currency';

export function getBookingStatusBadgeProps(status: BookingStatus): {
  variant: BadgeVariant;
  icon: typeof CheckCircle;
} {
  switch (status) {
    case 'CONFIRMED':
      return { variant: 'success', icon: CheckCircle };
    case 'COMPLETED':
      return { variant: 'navy', icon: CheckCircle };
    case 'PENDING':
      return { variant: 'warning', icon: Clock };
    case 'CANCELLED':
      return { variant: 'danger', icon: XCircle };
    default:
      return { variant: 'neutral', icon: FileDashed };
  }
}

export interface BookingsTableProps {
  bookings: EnrichedBooking[];
  totalCount: number;
  page: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  canEdit: boolean;
  isAdmin?: boolean;
  onView: (booking: EnrichedBooking) => void;
  onEdit: (booking: EnrichedBooking) => void;
  onPrint: (booking: EnrichedBooking) => void;
}

export function BookingsTable({
  bookings,
  totalCount,
  page,
  pageSize,
  onPageChange,
  canEdit,
  isAdmin = false,
  onView,
  onEdit,
  onPrint,
}: BookingsTableProps) {
  const { t, i18n } = useTranslation(['bookings', 'common']);
  const lang: AppLang = i18n.language === 'ar' ? 'ar' : 'fr';
  const totalPages = Math.max(1, Math.ceil(totalCount / pageSize));
  const start = totalCount === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = Math.min(totalCount, page * pageSize);

  return (
    <section className="bg-surface border border-border-default rounded-md shadow-[0_1px_2px_rgba(12,10,9,0.04)] overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-start border-collapse text-sm">
          <thead>
            <tr className="bg-muted border-b border-border-default text-text-muted text-xs font-semibold uppercase tracking-wider">
              <th className="py-3 px-md text-start whitespace-nowrap">{t('bookings:table.refDate')}</th>
              <th className="py-3 px-md text-start whitespace-nowrap">{t('bookings:table.hallEvent')}</th>
              <th className="py-3 px-md text-start whitespace-nowrap">{t('bookings:table.client')}</th>
              <th className="py-3 px-md text-end whitespace-nowrap">{t('bookings:table.netAmount')}</th>
              <th className="py-3 px-md text-start whitespace-nowrap">{t('bookings:table.paymentBalance')}</th>
              <th className="py-3 px-md text-center whitespace-nowrap">{t('bookings:table.status')}</th>
              <th className="py-3 px-md text-end whitespace-nowrap">{t('bookings:table.actions')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-subtle">
            {bookings.length === 0 ? (
              <tr>
                <td colSpan={7}>
                  <EmptyState
                    title={t('common:empty.title')}
                    description={t('common:empty.description')}
                  />
                </td>
              </tr>
            ) : (
              bookings.map((booking) => {
                const { variant, icon: StatusIcon } = getBookingStatusBadgeProps(booking.status);
                const percentPaid =
                  booking.total_price_millimes > 0
                    ? Math.min(
                        100,
                        Math.round((booking.total_paid_millimes / booking.total_price_millimes) * 100)
                      )
                    : 0;
                const progressColor =
                  booking.status === 'CANCELLED'
                    ? 'bg-border-default'
                    : percentPaid >= 100
                      ? 'bg-success'
                      : percentPaid > 0
                        ? 'bg-warning'
                        : 'bg-danger';

                return (
                  <tr
                    key={booking.id}
                    className="hover:bg-canvas/80 transition-colors duration-150 ease-out motion-reduce:transition-none"
                  >
                    {/* Ref & Date */}
                    <td className="py-3.5 px-md align-top whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onView(booking)}
                        className="text-start cursor-pointer group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold rounded-sm"
                      >
                        <BiDiText className="text-xs font-semibold text-text-primary group-hover:text-accent-gold block">
                          {booking.reference_code}
                        </BiDiText>
                      </button>
                      <span className="text-xs text-text-muted block mt-0.5">
                        {formatDateLocalized(booking.event_date, lang, { short: true })}
                      </span>
                      <span className="inline-flex items-center mt-1 px-2 py-0.5 rounded-sm bg-muted border border-border-subtle text-[11px] font-semibold text-text-secondary">
                        {t(`common:timeSlots.${booking.time_slot}`)}
                      </span>
                    </td>

                    {/* Hall & Event */}
                    <td className="py-3.5 px-md align-top whitespace-nowrap">
                      <div className="flex items-center gap-xs">
                        <span
                          aria-hidden="true"
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: booking.hall?.color_hex ?? 'var(--color-hall-brass)' }}
                        />
                        <span className="text-sm font-semibold text-text-primary">
                          {booking.hall
                            ? getLocalizedField(booking.hall.name, booking.hall.name_ar, lang)
                            : '—'}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center gap-xs">
                        <Badge variant="navy">{t(`common:eventTypes.${booking.event_type}`)}</Badge>
                        <span className="text-xs text-text-muted">
                          {t('bookings:table.guestsShort', { count: booking.guest_count })}
                        </span>
                      </div>
                    </td>

                    {/* Client */}
                    <td className="py-3.5 px-md align-top whitespace-nowrap">
                      <p className="text-sm font-semibold text-text-primary">
                        {booking.client?.full_name ?? '—'}
                      </p>
                      {booking.client?.phone && (
                        <BiDiText className="text-xs text-text-muted block mt-0.5">
                          {booking.client.phone}
                        </BiDiText>
                      )}
                      {booking.client?.cin && (
                        <BiDiText className="text-xs text-text-muted block">
                          {booking.client.cin}
                        </BiDiText>
                      )}
                    </td>

                    {/* Net Amount */}
                    <td className="py-3.5 px-md align-top text-end whitespace-nowrap">
                      <MoneyAmount
                        millimes={booking.total_price_millimes}
                        compact
                        className="text-sm font-semibold text-text-primary"
                      />
                      {booking.discount_millimes > 0 && (
                        <span className="block text-xs font-medium text-success mt-0.5">
                          {t('bookings:table.discountLabel', {
                            amount: formatMillimes(booking.discount_millimes, lang, { compact: true }),
                          })}
                        </span>
                      )}
                    </td>

                    {/* Payment Progress & Balance */}
                    <td className="py-3.5 px-md align-top whitespace-nowrap min-w-[160px]">
                      <div
                        role="progressbar"
                        aria-valuenow={percentPaid}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        className="h-1.5 w-full bg-muted rounded-full overflow-hidden"
                      >
                        <div className={`h-full rounded-full ${progressColor}`} style={{ width: `${percentPaid}%` }} />
                      </div>
                      <p className="text-xs mt-1.5 flex items-center gap-1">
                        <span className="text-text-muted">{t('bookings:table.remainingLabel')}</span>
                        <MoneyAmount
                          millimes={booking.balance_due_millimes}
                          compact
                          className={
                            booking.balance_due_millimes > 0 && booking.status !== 'CANCELLED'
                              ? 'font-semibold text-warning'
                              : 'font-semibold text-success'
                          }
                        />
                      </p>
                    </td>

                    {/* Status */}
                    <td className="py-3.5 px-md align-top text-center whitespace-nowrap">
                      <Badge variant={variant}>
                        <StatusIcon size={14} weight="fill" aria-hidden="true" />
                        <span>{t(`common:bookingStatuses.${booking.status}`)}</span>
                      </Badge>
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 px-md align-top text-end whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-0.5">
                        <button
                          type="button"
                          onClick={() => onView(booking)}
                          aria-label={t('bookings:table.view')}
                          className="min-h-9 min-w-9 inline-flex items-center justify-center rounded-sm text-text-secondary hover:bg-muted hover:text-text-primary cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold"
                        >
                          <Eye size={16} weight="regular" aria-hidden="true" />
                        </button>
                        {canEdit &&
                          (isAdmin ||
                            (booking.status !== 'COMPLETED' && booking.status !== 'CANCELLED')) && (
                          <button
                            type="button"
                            onClick={() => onEdit(booking)}
                            aria-label={t('bookings:table.edit')}
                            className="min-h-9 min-w-9 inline-flex items-center justify-center rounded-sm text-text-secondary hover:bg-muted hover:text-accent-gold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold"
                          >
                            <PencilSimple size={16} weight="regular" aria-hidden="true" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onPrint(booking)}
                          aria-label={t('bookings:table.print')}
                          className="min-h-9 min-w-9 inline-flex items-center justify-center rounded-sm text-text-secondary hover:bg-muted hover:text-text-primary cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold"
                        >
                          <Printer size={16} weight="regular" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      {totalCount > 0 && (
        <div className="px-md py-3 bg-canvas border-t border-border-subtle flex flex-wrap items-center justify-between gap-sm text-xs">
          <span className="text-text-muted font-medium">
            {t('bookings:table.paginationSummary', { start, end, total: totalCount })}
          </span>
          <div className="inline-flex items-center gap-xs">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => onPageChange(page - 1)}
              aria-label={t('bookings:table.prevPage')}
              className="min-h-9 min-w-9 inline-flex items-center justify-center rounded-sm border border-border-default bg-surface text-text-primary hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <CaretLeft size={16} weight="regular" aria-hidden="true" className="rtl:scale-x-[-1]" />
            </button>
            <span className="px-sm font-mono tabular-nums font-semibold text-text-primary">
              {page} / {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => onPageChange(page + 1)}
              aria-label={t('bookings:table.nextPage')}
              className="min-h-9 min-w-9 inline-flex items-center justify-center rounded-sm border border-border-default bg-surface text-text-primary hover:bg-muted disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <CaretRight size={16} weight="regular" aria-hidden="true" className="rtl:scale-x-[-1]" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
