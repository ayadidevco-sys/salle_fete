import { Receipt } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import type { AppLang } from '@/types/database';
import { Badge, BiDiText, Button, EmptyState, MoneyAmount } from '@/components/ui';
import { formatDateLocalized } from '@/utils/i18nHelpers';
import type { EnrichedPayment } from '../usePayments';

export interface PaymentsLedgerTableProps {
  payments: EnrichedPayment[];
  onViewReceipt: (payment: EnrichedPayment) => void;
  emptyVariant?: 'journal' | 'refunds';
}

export function PaymentsLedgerTable({
  payments,
  onViewReceipt,
  emptyVariant = 'journal',
}: PaymentsLedgerTableProps) {
  const { t, i18n } = useTranslation(['payments', 'common']);
  const lang: AppLang = i18n.language === 'ar' ? 'ar' : 'fr';

  if (payments.length === 0) {
    return (
      <div className="bg-surface border border-border-default rounded-md p-xl shadow-[0_1px_2px_rgba(12,10,9,0.04)]">
        <EmptyState
          title={
            emptyVariant === 'refunds'
              ? t('payments:table.emptyRefundsTitle')
              : t('payments:table.emptyTitle')
          }
          description={
            emptyVariant === 'refunds'
              ? t('payments:table.emptyRefundsDescription')
              : t('payments:table.emptyDescription')
          }
        />
      </div>
    );
  }

  return (
    <section className="bg-surface border border-border-default rounded-md overflow-hidden shadow-[0_1px_2px_rgba(12,10,9,0.04)]">
      <div className="overflow-x-auto">
        <table className="w-full text-start border-collapse">
          <thead>
            <tr className="border-b border-border-default bg-muted text-xs font-semibold uppercase tracking-wider text-text-muted">
              <th className="py-sm px-md text-start whitespace-nowrap">{t('payments:table.receipt')}</th>
              <th className="py-sm px-md text-start whitespace-nowrap">{t('payments:table.date')}</th>
              <th className="py-sm px-md text-start whitespace-nowrap">{t('payments:table.clientContract')}</th>
              <th className="py-sm px-md text-start whitespace-nowrap">{t('payments:table.type')}</th>
              <th className="py-sm px-md text-start whitespace-nowrap">{t('payments:table.method')}</th>
              <th className="py-sm px-md text-start whitespace-nowrap">{t('payments:table.chequeStatus')}</th>
              <th className="py-sm px-md text-end whitespace-nowrap">{t('payments:table.amount')}</th>
              <th className="py-sm px-md text-end whitespace-nowrap">{t('payments:table.actions')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-subtle">
            {payments.map((p) => {
              const isRefund = p.tx_type === 'REFUND';
              const isCheck = p.method === 'CHECK';

              const statusBadge = isCheck && p.check_status ? (
                <Badge
                  variant={
                    p.check_status === 'CLEARED'
                      ? 'success'
                      : p.check_status === 'BOUNCED'
                        ? 'danger'
                        : 'warning'
                  }
                >
                  {t(`common:checkStatuses.${p.check_status}`)}
                </Badge>
              ) : (
                <Badge variant="success">{t('payments:table.validated')}</Badge>
              );

              return (
                <tr
                  key={p.id}
                  className="hover:bg-canvas transition-colors duration-150 ease-out motion-reduce:transition-none"
                >
                  <td className="py-sm px-md whitespace-nowrap">
                    <BiDiText className="text-xs font-semibold text-text-primary">
                      {p.receipt_number}
                    </BiDiText>
                  </td>
                  <td className="py-sm px-md whitespace-nowrap">
                    <BiDiText className="text-xs text-text-secondary">
                      {formatDateLocalized(p.payment_date, lang, { short: true })}
                    </BiDiText>
                  </td>
                  <td className="py-sm px-md">
                    <div className="flex flex-col min-w-[140px]">
                      <span className="text-xs font-semibold text-text-primary truncate">
                        {p.booking?.client?.full_name ?? '—'}
                      </span>
                      {p.booking ? (
                        <Link
                          to={`/bookings?contract=${p.booking.id}`}
                          className="text-xs text-accent-gold hover:underline w-fit focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold rounded-xs"
                        >
                          <BiDiText>{p.booking.reference_code}</BiDiText>
                        </Link>
                      ) : null}
                    </div>
                  </td>
                  <td className="py-sm px-md whitespace-nowrap">
                    <Badge variant={isRefund ? 'danger' : 'success'}>
                      {isRefund ? t('payments:table.txRefund') : t('payments:table.txPayment')}
                    </Badge>
                  </td>
                  <td className="py-sm px-md text-xs text-text-secondary whitespace-nowrap">
                    {t(`common:paymentMethods.${p.method}`)}
                  </td>
                  <td className="py-sm px-md">
                    <div className="flex items-center gap-xs flex-wrap">
                      {isCheck ? (
                        <span className="text-xs text-text-secondary">
                          {p.bank_name ?? '—'}
                          {p.check_number ? (
                            <>
                              {' · '}
                              <BiDiText>{p.check_number}</BiDiText>
                            </>
                          ) : null}
                          {p.check_due_date ? (
                            <>
                              {' · '}
                              {t('payments:table.duePrefix')}{' '}
                              <BiDiText>
                                {formatDateLocalized(p.check_due_date, lang, { short: true })}
                              </BiDiText>
                            </>
                          ) : null}
                        </span>
                      ) : p.notes ? (
                        <span className="text-xs text-text-secondary truncate max-w-[200px]">
                          {p.notes}
                        </span>
                      ) : null}
                      {statusBadge}
                    </div>
                  </td>
                  <td className="py-sm px-md text-end whitespace-nowrap">
                    <MoneyAmount
                      millimes={p.amount_millimes}
                      prefix={isRefund ? '- ' : ''}
                      className={
                        isRefund
                          ? 'text-sm font-semibold text-danger'
                          : 'text-sm font-semibold text-text-primary'
                      }
                    />
                  </td>
                  <td className="py-sm px-md text-end whitespace-nowrap">
                    <Button
                      variant="secondary"
                      size="sm"
                      startIcon={<Receipt size={14} weight="regular" aria-hidden="true" />}
                      onClick={() => onViewReceipt(p)}
                    >
                      {t('payments:actions.viewReceipt')}
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
