import {
  ArrowCounterClockwise,
  Bank,
  CheckCircle,
  Receipt,
  WarningCircle,
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import type { AppLang, CheckStatus } from '@/types/database';
import { Badge, BiDiText, Button, EmptyState, MoneyAmount } from '@/components/ui';
import { formatDateLocalized } from '@/utils/i18nHelpers';
import type { EnrichedPayment } from '../usePayments';

export interface ChequesTrackerTableProps {
  cheques: EnrichedPayment[];
  canUpdateStatus: boolean;
  isUpdatingId: string | null;
  onUpdateStatus: (payment: EnrichedPayment, nextStatus: CheckStatus) => void;
  onViewReceipt: (payment: EnrichedPayment) => void;
}

export function ChequesTrackerTable({
  cheques,
  canUpdateStatus,
  isUpdatingId,
  onUpdateStatus,
  onViewReceipt,
}: ChequesTrackerTableProps) {
  const { t, i18n } = useTranslation(['payments', 'common']);
  const lang: AppLang = i18n.language === 'ar' ? 'ar' : 'fr';

  if (cheques.length === 0) {
    return (
      <div className="bg-surface border border-border-default rounded-md p-xl shadow-[0_1px_2px_rgba(12,10,9,0.04)]">
        <EmptyState
          title={t('payments:table.emptyChequesTitle')}
          description={t('payments:table.emptyChequesDescription')}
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
              <th className="py-sm px-md text-start whitespace-nowrap">{t('payments:table.clientContract')}</th>
              <th className="py-sm px-md text-start whitespace-nowrap">{t('payments:table.bankRef')}</th>
              <th className="py-sm px-md text-start whitespace-nowrap">{t('payments:table.dueDate')}</th>
              <th className="py-sm px-md text-start whitespace-nowrap">{t('payments:table.chequeStatus')}</th>
              <th className="py-sm px-md text-end whitespace-nowrap">{t('payments:table.amount')}</th>
              <th className="py-sm px-md text-end whitespace-nowrap">{t('payments:table.actions')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-subtle">
            {cheques.map((p) => {
              const status = p.check_status ?? 'PENDING';
              const busy = isUpdatingId === p.id;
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
                  <td className="py-sm px-md">
                    <div className="flex flex-col min-w-[140px]">
                      <span className="text-xs font-semibold text-text-primary truncate">
                        {p.booking?.client?.full_name ?? '—'}
                      </span>
                      {p.booking && (
                        <Link
                          to={`/bookings?contract=${p.booking.id}`}
                          className="text-xs text-accent-gold hover:underline w-fit focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold rounded-xs"
                        >
                          <BiDiText>{p.booking.reference_code}</BiDiText>
                        </Link>
                      )}
                    </div>
                  </td>
                  <td className="py-sm px-md whitespace-nowrap">
                    <div className="flex items-center gap-xs text-xs text-text-primary">
                      <Bank size={14} weight="regular" aria-hidden="true" className="text-text-muted shrink-0" />
                      <span className="font-medium">{p.bank_name ?? '—'}</span>
                      {p.check_number && (
                        <BiDiText className="text-text-secondary">#{p.check_number}</BiDiText>
                      )}
                    </div>
                  </td>
                  <td className="py-sm px-md whitespace-nowrap">
                    {p.check_due_date ? (
                      <BiDiText className="text-xs font-medium text-text-primary">
                        {formatDateLocalized(p.check_due_date, lang, { short: true })}
                      </BiDiText>
                    ) : (
                      <span className="text-xs text-text-muted">—</span>
                    )}
                  </td>
                  <td className="py-sm px-md whitespace-nowrap">
                    <Badge
                      variant={
                        status === 'CLEARED'
                          ? 'success'
                          : status === 'BOUNCED'
                            ? 'danger'
                            : 'warning'
                      }
                    >
                      {t(`common:checkStatuses.${status}`)}
                    </Badge>
                  </td>
                  <td className="py-sm px-md text-end whitespace-nowrap">
                    <MoneyAmount
                      millimes={p.amount_millimes}
                      className="text-sm font-semibold text-text-primary"
                    />
                  </td>
                  <td className="py-sm px-md text-end whitespace-nowrap">
                    <div className="inline-flex items-center justify-end gap-xs">
                      {canUpdateStatus && status === 'PENDING' && (
                        <>
                          <Button
                            variant="secondary"
                            size="sm"
                            disabled={busy}
                            title={t('payments:actions.markCleared')}
                            aria-label={t('payments:actions.markCleared')}
                            startIcon={<CheckCircle size={14} weight="fill" aria-hidden="true" className="text-success" />}
                            onClick={() => onUpdateStatus(p, 'CLEARED')}
                          >
                            {t('common:checkStatuses.CLEARED')}
                          </Button>
                          <Button
                            variant="secondary"
                            size="sm"
                            disabled={busy}
                            title={t('payments:actions.markBounced')}
                            aria-label={t('payments:actions.markBounced')}
                            startIcon={<WarningCircle size={14} weight="fill" aria-hidden="true" className="text-danger" />}
                            onClick={() => onUpdateStatus(p, 'BOUNCED')}
                          >
                            {t('common:checkStatuses.BOUNCED')}
                          </Button>
                        </>
                      )}
                      {canUpdateStatus && status !== 'PENDING' && (
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={busy}
                          title={t('payments:actions.markPending')}
                          aria-label={t('payments:actions.markPending')}
                          startIcon={<ArrowCounterClockwise size={14} weight="regular" aria-hidden="true" />}
                          onClick={() => onUpdateStatus(p, 'PENDING')}
                        />
                      )}
                      <Button
                        variant="secondary"
                        size="sm"
                        startIcon={<Receipt size={14} weight="regular" aria-hidden="true" />}
                        onClick={() => onViewReceipt(p)}
                      >
                        {t('payments:actions.viewReceipt')}
                      </Button>
                    </div>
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
