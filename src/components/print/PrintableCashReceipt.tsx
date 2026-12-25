import { useTranslation } from 'react-i18next';
import type {
  BookingWithBalance,
  Client,
  Hall,
  Payment,
  VenueSettings,
} from '@/types/database';
import { BiDiText, MoneyAmount } from '@/components/ui';
import { formatDateLocalized } from '@/utils/i18nHelpers';
import type { ReceiptCumulativeTotals } from '@/utils/receiptTotals';
import type { PrintLangMode } from './PrintLanguageToggle';

export interface PrintableCashReceiptProps {
  payment: Payment;
  booking: BookingWithBalance | null;
  client: Client | null;
  hall: Hall | null;
  venueSettings: VenueSettings | null;
  langMode: PrintLangMode;
  /** Optional historical cumulative totals *as of* this receipt (Choix B). */
  cumulativeTotals?: ReceiptCumulativeTotals;
}

/**
 * XSS-safe official React cash receipt / refund voucher.
 * Supports Français, العربية (RTL), and Bilingue modes via safe React print portal.
 */
export function PrintableCashReceipt({
  payment,
  booking,
  client,
  hall,
  venueSettings,
  langMode,
  cumulativeTotals,
}: PrintableCashReceiptProps) {
  const { i18n } = useTranslation(['print', 'common']);
  const tFr = i18n.getFixedT('fr', 'print');
  const tAr = i18n.getFixedT('ar', 'print');
  const tCommonFr = i18n.getFixedT('fr', 'common');
  const tCommonAr = i18n.getFixedT('ar', 'common');

  const isAr = langMode === 'ar';
  const isBi = langMode === 'bi';
  const isRefund = payment.tx_type === 'REFUND';
  const isCheck = payment.method === 'CHECK';
  const isBouncedCheck = isCheck && payment.check_status === 'BOUNCED';
  const isPendingCheck = isCheck && payment.check_status === 'PENDING';
  const moneyLang = isAr ? 'ar' : 'fr';

  const checkStatusText =
    isCheck && payment.check_status
      ? isBi
        ? `${tCommonFr(`checkStatuses.${payment.check_status}`)} / ${tCommonAr(`checkStatuses.${payment.check_status}`)}`
        : isAr
          ? tCommonAr(`checkStatuses.${payment.check_status}`)
          : tCommonFr(`checkStatuses.${payment.check_status}`)
      : null;

  const displayedTotalPaid = cumulativeTotals?.totalPaidMillimes ?? booking?.total_paid_millimes ?? 0;
  const displayedBalanceDue =
    cumulativeTotals?.balanceDueMillimes ?? booking?.balance_due_millimes ?? 0;

  const label = (key: string) =>
    isBi ? `${tFr(key)} / ${tAr(key)}` : isAr ? tAr(key) : tFr(key);

  const venueNameFr = venueSettings?.name ?? 'Dar El Fête';
  const venueNameAr = venueSettings?.name_ar ?? venueNameFr;
  const venueName = isBi
    ? `${venueNameFr} — ${venueNameAr}`
    : isAr
      ? venueNameAr
      : venueNameFr;

  const venueAddrFr = venueSettings?.address ?? '';
  const venueAddrAr = venueSettings?.address_ar ?? venueAddrFr;
  const venueAddr = isAr ? venueAddrAr : venueAddrFr;

  const hallName = hall
    ? isBi && hall.name_ar
      ? `${hall.name} / ${hall.name_ar}`
      : isAr
        ? hall.name_ar ?? hall.name
        : hall.name
    : '—';

  const methodText = isBi
    ? `${tCommonFr(`paymentMethods.${payment.method}`)} / ${tCommonAr(`paymentMethods.${payment.method}`)}`
    : isAr
      ? tCommonAr(`paymentMethods.${payment.method}`)
      : tCommonFr(`paymentMethods.${payment.method}`);

  const docTitle = isRefund
    ? label('receipt.refundDocLabel')
    : label('receipt.docLabel');

  return (
    <article
      dir={isAr ? 'rtl' : 'ltr'}
      lang={isAr ? 'ar' : isBi ? undefined : 'fr'}
      className="print-surface print-avoid-break bg-surface border border-border-default rounded-sm p-lg flex flex-col gap-md text-text-primary max-w-[32rem] mx-auto"
    >
      {/* Venue Letterhead */}
      <header className="text-center flex flex-col items-center gap-xs pb-sm border-b border-dashed border-border-default">
        <p className="text-[11px] font-semibold uppercase tracking-widest text-accent-gold">
          {docTitle}
        </p>
        <h3
          className={[
            'text-xl font-bold tracking-wide text-text-primary leading-tight',
            isAr ? 'font-display-bilingual' : 'font-display',
          ].join(' ')}
        >
          {venueName}
        </h3>
        {venueAddr && (
          <p className="text-xs text-text-secondary">{venueAddr}</p>
        )}
        <div className="flex flex-wrap items-center justify-center gap-sm font-mono text-xs text-text-muted">
          {venueSettings?.phone && <BiDiText>{venueSettings.phone}</BiDiText>}
          {venueSettings?.phone && venueSettings?.matricule_fiscal && <span aria-hidden="true">·</span>}
          {venueSettings?.matricule_fiscal && (
            <span>
              MF : <BiDiText>{venueSettings.matricule_fiscal}</BiDiText>
            </span>
          )}
        </div>
      </header>

      {/* Monospace Receipt Ref & Date */}
      <div className="flex flex-wrap items-center justify-between gap-sm py-xs border-b border-dashed border-border-default font-mono text-xs text-text-primary tabular-nums">
        <span>
          {label('receipt.receiptNumber')} : <BiDiText className="font-semibold">{payment.receipt_number}</BiDiText>
        </span>
        <span>
          {label('receipt.dateLabel')} :{' '}
          <BiDiText>{formatDateLocalized(payment.payment_date, moneyLang, { short: true })}</BiDiText>
        </span>
      </div>

      {/* Key-Value Table */}
      <dl className="flex flex-col gap-xs text-sm">
        <div className="flex items-baseline justify-between gap-sm py-1.5 border-b border-border-subtle">
          <dt className="text-xs font-semibold text-text-muted">{label('receipt.client')}</dt>
          <dd className="text-xs font-semibold text-text-primary text-end">
            {client?.full_name ?? '—'}
          </dd>
        </div>

        {client?.phone && (
          <div className="flex items-baseline justify-between gap-sm py-1.5 border-b border-border-subtle">
            <dt className="text-xs font-semibold text-text-muted">{label('receipt.phone')}</dt>
            <dd className="text-xs font-medium text-text-primary">
              <BiDiText>{client.phone}</BiDiText>
            </dd>
          </div>
        )}

        {booking && (
          <div className="flex items-baseline justify-between gap-sm py-1.5 border-b border-border-subtle">
            <dt className="text-xs font-semibold text-text-muted">{label('receipt.contractAndDate')}</dt>
            <dd className="text-xs font-mono text-text-primary text-end">
              <BiDiText>{booking.reference_code}</BiDiText>
              <span className="mx-1 text-text-muted" aria-hidden="true">·</span>
              <BiDiText>{formatDateLocalized(booking.event_date, moneyLang, { short: true })}</BiDiText>
            </dd>
          </div>
        )}

        <div className="flex items-baseline justify-between gap-sm py-1.5 border-b border-border-subtle">
          <dt className="text-xs font-semibold text-text-muted">{label('receipt.hall')}</dt>
          <dd className="text-xs font-semibold text-text-primary text-end">{hallName}</dd>
        </div>

        <div className="flex items-baseline justify-between gap-sm py-1.5 border-b border-border-subtle">
          <dt className="text-xs font-semibold text-text-muted">{label('receipt.method')}</dt>
          <dd className="text-xs font-medium text-text-primary text-end">
            {methodText}
            {payment.method === 'CHECK' && payment.check_number && (
              <>
                {' '}
                · {label('receipt.checkRef')} <BiDiText>{payment.check_number}</BiDiText>
                {payment.bank_name ? ` (${payment.bank_name})` : ''}
              </>
            )}
            {checkStatusText && (
              <span
                className={[
                  'ms-1.5 inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border align-middle',
                  isBouncedCheck
                    ? 'bg-danger-soft border-danger-border text-danger'
                    : isPendingCheck
                      ? 'bg-warning-soft border-warning-border text-warning'
                      : 'bg-success-soft border-success-border text-success',
                ].join(' ')}
              >
                {checkStatusText}
              </span>
            )}
          </dd>
        </div>

        {payment.method === 'CHECK' && payment.check_due_date && (
          <div className="flex items-baseline justify-between gap-sm py-1.5 border-b border-border-subtle">
            <dt className="text-xs font-semibold text-text-muted">{label('receipt.dueDate')}</dt>
            <dd className="text-xs font-mono text-text-primary">
              <BiDiText>{formatDateLocalized(payment.check_due_date, moneyLang, { short: true })}</BiDiText>
            </dd>
          </div>
        )}

        {payment.notes && (
          <div className="flex items-baseline justify-between gap-sm py-1.5 border-b border-border-subtle">
            <dt className="text-xs font-semibold text-text-muted">{label('receipt.notes')}</dt>
            <dd className="text-xs text-text-secondary text-end break-words max-w-[65%]">
              {payment.notes}
            </dd>
          </div>
        )}
      </dl>

      {/* Prominent Amount Box (color-coded by refund / cheque status) */}
      <div
        className={[
          'rounded-sm p-md flex items-center justify-between gap-sm border',
          isRefund || isBouncedCheck
            ? 'bg-danger-soft border-danger-border'
            : isPendingCheck
              ? 'bg-warning-soft border-warning-border'
              : 'bg-success-soft border-success-border',
        ].join(' ')}
      >
        <div className="flex flex-col gap-0.5">
          <span
            className={[
              'text-xs font-bold uppercase tracking-wider',
              isRefund || isBouncedCheck
                ? 'text-danger'
                : isPendingCheck
                  ? 'text-warning'
                  : 'text-success',
            ].join(' ')}
          >
            {isRefund ? label('receipt.amountRefunded') : label('receipt.amountPaid')}
          </span>
          {(isBouncedCheck || isPendingCheck) && checkStatusText && (
            <span
              className={[
                'text-[11px] font-semibold',
                isBouncedCheck ? 'text-danger' : 'text-warning',
              ].join(' ')}
            >
              {checkStatusText}
            </span>
          )}
        </div>
        <MoneyAmount
          millimes={payment.amount_millimes}
          lang={moneyLang}
          prefix={isRefund ? '- ' : ''}
          className={[
            'text-lg font-bold',
            isRefund || isBouncedCheck
              ? 'text-danger'
              : isPendingCheck
                ? 'text-warning'
                : 'text-success',
          ].join(' ')}
        />
      </div>

      {/* Contract Totals Summary (historical as-of this receipt when cumulativeTotals is provided) */}
      {booking && (
        <div className="grid grid-cols-3 gap-xs pt-sm border-t border-dashed border-border-default text-center">
          <div>
            <p className="text-[11px] font-semibold text-text-muted">{label('receipt.totalNet')}</p>
            <MoneyAmount
              millimes={booking.total_price_millimes}
              lang={moneyLang}
              compact
              className="text-xs font-semibold text-text-primary mt-0.5"
            />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-text-muted">{label('receipt.totalSettled')}</p>
            <MoneyAmount
              millimes={displayedTotalPaid}
              lang={moneyLang}
              compact
              className="text-xs font-semibold text-success mt-0.5"
            />
          </div>
          <div>
            <p className="text-[11px] font-semibold text-text-muted">{label('receipt.balanceDue')}</p>
            <MoneyAmount
              millimes={displayedBalanceDue}
              lang={moneyLang}
              compact
              className={[
                'text-xs font-semibold mt-0.5',
                displayedBalanceDue > 0 ? 'text-warning' : 'text-text-primary',
              ].join(' ')}
            />
          </div>
        </div>
      )}

      {/* Signature & Stamp Box */}
      <div className="border border-dashed border-border-default rounded-sm p-md flex flex-col justify-between min-h-[76px]">
        <span className="text-xs font-semibold text-text-muted">{label('receipt.signature')}</span>
        <span className="text-xs font-medium text-text-muted text-end">{venueName}</span>
      </div>
    </article>
  );
}
