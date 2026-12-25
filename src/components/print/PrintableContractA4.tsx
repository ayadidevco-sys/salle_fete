import { useTranslation } from 'react-i18next';
import type {
  BookingExtra,
  BookingWithBalance,
  Client,
  Hall,
  Payment,
  VenueSettings,
} from '@/types/database';
import { BiDiText, MoneyAmount } from '@/components/ui';
import { formatDateLocalized } from '@/utils/i18nHelpers';
import type { PrintLangMode } from './PrintLanguageToggle';

export interface PrintableContractA4Props {
  booking: BookingWithBalance;
  client: Client | null;
  hall: Hall | null;
  extras: BookingExtra[];
  payments: Payment[];
  venueSettings: VenueSettings | null;
  langMode: PrintLangMode;
}

/**
 * XSS-safe official A4 venue rental contract.
 * Supports Français, العربية (RTL), and Bilingue modes via safe React print portal.
 */
export function PrintableContractA4({
  booking,
  client,
  hall,
  extras,
  payments,
  venueSettings,
  langMode,
}: PrintableContractA4Props) {
  const { i18n } = useTranslation(['print', 'common']);
  const tFr = i18n.getFixedT('fr', 'print');
  const tAr = i18n.getFixedT('ar', 'print');
  const tCommonFr = i18n.getFixedT('fr', 'common');
  const tCommonAr = i18n.getFixedT('ar', 'common');

  const isAr = langMode === 'ar';
  const isBi = langMode === 'bi';
  const moneyLang = isAr ? 'ar' : 'fr';

  const label = (key: string) =>
    isBi ? `${tFr(key)} / ${tAr(key)}` : isAr ? tAr(key) : tFr(key);

  const enumText = (prefix: string, code: string) =>
    isBi
      ? `${tCommonFr(`${prefix}.${code}`)} / ${tCommonAr(`${prefix}.${code}`)}`
      : isAr
        ? tCommonAr(`${prefix}.${code}`)
        : tCommonFr(`${prefix}.${code}`);

  const venueNameFr = venueSettings?.name ?? 'Dar El Fête';
  const venueNameAr = venueSettings?.name_ar ?? venueNameFr;
  const venueName = isBi
    ? `${venueNameFr} — ${venueNameAr}`
    : isAr
      ? venueNameAr
      : venueNameFr;

  const venueAddrFr = venueSettings?.address ?? '';
  const venueAddrAr = venueSettings?.address_ar ?? venueAddrFr;
  const venueAddr = isBi && venueAddrAr && venueAddrAr !== venueAddrFr
    ? `${venueAddrFr} — ${venueAddrAr}`
    : isAr
      ? venueAddrAr
      : venueAddrFr;

  const hallName = hall
    ? isBi && hall.name_ar
      ? `${hall.name} / ${hall.name_ar}`
      : isAr
        ? hall.name_ar ?? hall.name
        : hall.name
    : '—';

  const termsFr = venueSettings?.contract_terms_fr || tFr('contract.defaultTerms');
  const termsAr = venueSettings?.contract_terms_ar || tAr('contract.defaultTerms');

  return (
    <article
      dir={isAr ? 'rtl' : 'ltr'}
      lang={isAr ? 'ar' : isBi ? undefined : 'fr'}
      className="print-surface bg-surface border border-border-default rounded-sm p-xl flex flex-col gap-lg text-text-primary max-w-4xl mx-auto"
    >
      {/* Letterhead */}
      <header className="flex flex-wrap items-start justify-between gap-md pb-md border-b-2 border-accent-gold">
        <div className="min-w-0 flex-1">
          <h2
            className={[
              'text-2xl font-bold text-text-primary leading-tight',
              isAr ? 'font-display-bilingual' : 'font-display',
            ].join(' ')}
          >
            {venueName}
          </h2>
          {venueAddr && (
            <p className="text-xs text-text-secondary mt-1">{venueAddr}</p>
          )}
        </div>
        <div className="text-end text-xs font-mono text-text-muted space-y-0.5 shrink-0">
          {venueSettings?.phone && (
            <p>
              <BiDiText>{venueSettings.phone}</BiDiText>
            </p>
          )}
          {venueSettings?.email && <p>{venueSettings.email}</p>}
          {venueSettings?.matricule_fiscal && (
            <p>
              MF : <BiDiText>{venueSettings.matricule_fiscal}</BiDiText>
            </p>
          )}
        </div>
      </header>

      {/* Document Title & Reference */}
      <div className="text-center space-y-1">
        <h1 className="text-lg font-bold tracking-wide uppercase text-text-primary">
          {label('contract.docTitle')}
        </h1>
        <p className="text-sm font-mono font-semibold text-accent-gold">
          {label('contract.refLabel')} <BiDiText>{booking.reference_code}</BiDiText>
        </p>
        <p className="text-xs text-text-muted">
          {enumText('bookingStatuses', booking.status)}
        </p>
      </div>

      {/* Parties Grid */}
      <section className="grid grid-cols-1 sm:grid-cols-2 gap-md print-avoid-break">
        <div className="border border-border-default rounded-sm p-md bg-canvas space-y-1 text-xs">
          <h3 className="text-[11px] font-bold uppercase tracking-wider text-text-muted border-b border-border-subtle pb-1 mb-2">
            {label('contract.partyClient')}
          </h3>
          <p className="text-sm font-semibold text-text-primary">{client?.full_name ?? '—'}</p>
          {client?.cin && (
            <p className="text-text-secondary">
              {label('contract.cinLabel')} : <BiDiText className="font-mono">{client.cin}</BiDiText>
            </p>
          )}
          {client?.phone && (
            <p className="text-text-secondary">
              {label('contract.phoneLabel')} : <BiDiText className="font-mono">{client.phone}</BiDiText>
              {client.secondary_phone ? (
                <>
                  {' / '}
                  <BiDiText className="font-mono">{client.secondary_phone}</BiDiText>
                </>
              ) : null}
            </p>
          )}
          {client?.address && (
            <p className="text-text-secondary">
              {label('contract.addressLabel')} : {client.address}
            </p>
          )}
        </div>

        <div className="border border-border-default rounded-sm p-md bg-canvas space-y-1 text-xs">
          <h3 className="text-[11px] font-bold uppercase tracking-wider text-text-muted border-b border-border-subtle pb-1 mb-2">
            {label('contract.partyEvent')}
          </h3>
          <p className="text-sm font-semibold text-text-primary">{hallName}</p>
          <p className="text-text-secondary">
            {label('contract.eventDateLabel')} :{' '}
            <BiDiText className="font-mono font-medium">
              {formatDateLocalized(booking.event_date, moneyLang)}
            </BiDiText>
          </p>
          <p className="text-text-secondary">
            {label('contract.slotLabel')} : {enumText('timeSlots', booking.time_slot)} ({enumText('rateTiers', booking.applied_tier)})
          </p>
          <p className="text-text-secondary">
            {label('contract.eventTypeLabel')} : {enumText('eventTypes', booking.event_type)} ·{' '}
            {label('contract.guestsLabel')} : <span className="font-mono tabular-nums">{booking.guest_count}</span>
          </p>
        </div>
      </section>

      {/* Itemized Pricing Table */}
      <section className="print-avoid-break">
        <table className="w-full text-xs border-collapse border border-border-default">
          <thead>
            <tr className="bg-muted border-b border-border-default text-text-muted uppercase tracking-wider">
              <th className="py-2 px-3 text-start font-semibold">{label('contract.designation')}</th>
              <th className="py-2 px-3 text-center font-semibold w-16">{label('contract.qty')}</th>
              <th className="py-2 px-3 text-end font-semibold w-32">{label('contract.unitPrice')}</th>
              <th className="py-2 px-3 text-end font-semibold w-36">{label('contract.subtotal')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-subtle">
            <tr>
              <td className="py-2.5 px-3 text-text-primary font-medium">
                {label('contract.baseHall')} — {hallName} ({enumText('timeSlots', booking.time_slot)} · {enumText('rateTiers', booking.applied_tier)})
              </td>
              <td className="py-2.5 px-3 text-center font-mono tabular-nums">1</td>
              <td className="py-2.5 px-3 text-end">
                <MoneyAmount millimes={booking.base_price_millimes} lang={moneyLang} />
              </td>
              <td className="py-2.5 px-3 text-end font-semibold">
                <MoneyAmount millimes={booking.base_price_millimes} lang={moneyLang} />
              </td>
            </tr>
            {extras.map((extra) => (
              <tr key={extra.id}>
                <td className="py-2.5 px-3 text-text-secondary break-words">{extra.label}</td>
                <td className="py-2.5 px-3 text-center font-mono tabular-nums">{extra.quantity}</td>
                <td className="py-2.5 px-3 text-end">
                  <MoneyAmount millimes={extra.unit_price_millimes} lang={moneyLang} />
                </td>
                <td className="py-2.5 px-3 text-end">
                  <MoneyAmount millimes={extra.quantity * extra.unit_price_millimes} lang={moneyLang} />
                </td>
              </tr>
            ))}
            {booking.discount_millimes > 0 && (
              <tr>
                <td className="py-2.5 px-3 text-success font-medium" colSpan={3}>
                  {label('contract.discount')}
                  {booking.discount_reason ? ` (${booking.discount_reason})` : ''}
                </td>
                <td className="py-2.5 px-3 text-end">
                  <MoneyAmount
                    millimes={booking.discount_millimes}
                    lang={moneyLang}
                    prefix="- "
                    className="text-success font-semibold"
                  />
                </td>
              </tr>
            )}
          </tbody>
          <tfoot className="bg-muted border-t border-border-default">
            <tr className="font-bold text-sm">
              <td className="py-2.5 px-3 text-text-primary" colSpan={3}>
                {label('contract.totalNet')}
              </td>
              <td className="py-2.5 px-3 text-end">
                <MoneyAmount millimes={booking.total_price_millimes} lang={moneyLang} />
              </td>
            </tr>
            <tr>
              <td className="py-1.5 px-3 text-success font-medium" colSpan={3}>
                {label('contract.totalPaid')}
              </td>
              <td className="py-1.5 px-3 text-end">
                <MoneyAmount
                  millimes={booking.total_paid_millimes}
                  lang={moneyLang}
                  className="text-success font-semibold"
                />
              </td>
            </tr>
            {booking.pending_checks_millimes > 0 && (
              <tr>
                <td className="py-1.5 px-3 text-warning font-medium" colSpan={3}>
                  {label('contract.pendingChecks')}
                </td>
                <td className="py-1.5 px-3 text-end">
                  <MoneyAmount
                    millimes={booking.pending_checks_millimes}
                    lang={moneyLang}
                    className="text-warning font-semibold"
                  />
                </td>
              </tr>
            )}
            <tr className="border-t border-border-default font-bold">
              <td className="py-2 px-3 text-text-primary" colSpan={3}>
                {label('contract.balanceDue')}
              </td>
              <td className="py-2 px-3 text-end">
                <MoneyAmount
                  millimes={booking.balance_due_millimes}
                  lang={moneyLang}
                  className={booking.balance_due_millimes > 0 ? 'text-warning' : 'text-success'}
                />
              </td>
            </tr>
          </tfoot>
        </table>
      </section>

      {/* Payments Summary */}
      <section className="space-y-xs print-avoid-break">
        <h3 className="text-xs font-bold uppercase tracking-wider text-text-muted">
          {label('contract.paymentsSummary')}
        </h3>
        {payments.length === 0 ? (
          <p className="text-xs text-text-muted border border-border-subtle rounded-sm p-sm">
            {label('contract.noPayments')}
          </p>
        ) : (
          <table className="w-full text-xs border-collapse border border-border-subtle">
            <tbody>
              {payments.map((p) => (
                <tr key={p.id} className="border-b border-border-subtle last:border-b-0">
                  <td className="py-1.5 px-3 font-mono">
                    <BiDiText>{p.receipt_number}</BiDiText>
                  </td>
                  <td className="py-1.5 px-3 font-mono text-text-muted">
                    <BiDiText>{formatDateLocalized(p.payment_date, moneyLang, { short: true })}</BiDiText>
                  </td>
                  <td className="py-1.5 px-3 text-text-secondary">
                    {enumText('paymentMethods', p.method)}
                    {p.check_number ? ` · ${p.check_number}` : ''}
                    {p.check_status ? ` (${enumText('checkStatuses', p.check_status)})` : ''}
                  </td>
                  <td className="py-1.5 px-3 text-end">
                    <MoneyAmount
                      millimes={p.amount_millimes}
                      lang={moneyLang}
                      prefix={p.tx_type === 'REFUND' ? '- ' : ''}
                      className={p.tx_type === 'REFUND' ? 'text-danger font-semibold' : 'text-text-primary font-semibold'}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      {/* Terms */}
      <section className="space-y-xs text-[11px] text-text-secondary leading-relaxed print-avoid-break border-t border-border-subtle pt-md">
        <h3 className="text-xs font-bold uppercase tracking-wider text-text-muted">
          {label('contract.termsTitle')}
        </h3>
        {(isBi || !isAr) && (
          <p dir="ltr" className="whitespace-pre-line">{termsFr}</p>
        )}
        {(isBi || isAr) && (
          <p dir="rtl" className="whitespace-pre-line mt-1">{termsAr}</p>
        )}
      </section>

      {/* Signatures */}
      <section className="grid grid-cols-2 gap-md pt-sm print-avoid-break">
        <div className="border border-dashed border-border-default rounded-sm p-md min-h-[88px] flex flex-col justify-between">
          <span className="text-xs font-semibold text-text-muted">
            {label('contract.signatureClient')}
          </span>
          <span className="text-xs text-text-secondary">{client?.full_name ?? ''}</span>
        </div>
        <div className="border border-dashed border-border-default rounded-sm p-md min-h-[88px] flex flex-col justify-between">
          <span className="text-xs font-semibold text-text-muted">
            {label('contract.signatureVenue')}
          </span>
          <span className="text-xs text-text-secondary text-end">{venueName}</span>
        </div>
      </section>
    </article>
  );
}
