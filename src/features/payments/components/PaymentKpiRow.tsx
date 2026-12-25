import { CreditCard, Money, Vault } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { Badge, MoneyAmount } from '@/components/ui';
import type { EnrichedPayment } from '../usePayments';

export interface PaymentKpiRowProps {
  payments: EnrichedPayment[];
  selectedMonthKey: string;
}

export function PaymentKpiRow({ payments, selectedMonthKey }: PaymentKpiRowProps) {
  const { t } = useTranslation('payments');

  let cashTotal = 0;
  let cashCount = 0;
  let chequeTotal = 0;
  let chequePendingCount = 0;
  let chequeDueThisPeriod = 0;
  let chequeBouncedCount = 0;
  let transferCardTotal = 0;
  let transferCardCount = 0;
  let netCollected = 0;

  const targetMonth =
    selectedMonthKey === 'all' ? new Date().toISOString().slice(0, 7) : selectedMonthKey;

  for (const p of payments) {
    const isRefund = p.tx_type === 'REFUND';
    const isBounced = p.method === 'CHECK' && p.check_status === 'BOUNCED';
    const isPendingCheck = p.method === 'CHECK' && p.check_status === 'PENDING';

    if (isRefund) {
      if (!isBounced && !isPendingCheck) {
        netCollected -= p.amount_millimes;
      }
      continue;
    }

    if (p.method === 'CASH') {
      cashTotal += p.amount_millimes;
      cashCount += 1;
      netCollected += p.amount_millimes;
    } else if (p.method === 'CHECK') {
      if (isBounced) {
        chequeBouncedCount += 1;
      } else {
        chequeTotal += p.amount_millimes;
        if (isPendingCheck) {
          chequePendingCount += 1;
          if (p.check_due_date && p.check_due_date.startsWith(targetMonth)) {
            chequeDueThisPeriod += p.amount_millimes;
          }
        } else {
          netCollected += p.amount_millimes;
        }
      }
    } else {
      transferCardTotal += p.amount_millimes;
      transferCardCount += 1;
      netCollected += p.amount_millimes;
    }
  }

  return (
    <section
      aria-label={t('kpi.netCollected')}
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-md items-stretch"
    >
      {/* Card 1: Obsidian Stone Hero Treasury Card */}
      <div className="bg-primary text-on-primary border border-text-secondary rounded-md p-md flex flex-col justify-between gap-xs shadow-[0_1px_2px_rgba(12,10,9,0.08)]">
        <div className="flex items-center justify-between gap-xs">
          <span className="text-xs font-semibold text-accent-gold-border">
            {t('kpi.netCollected')}
          </span>
          <Vault size={18} weight="regular" aria-hidden="true" className="text-accent-gold-border shrink-0" />
        </div>
        <MoneyAmount
          millimes={netCollected}
          compact
          className="text-xl font-bold text-on-primary"
        />
        <span className="text-xs text-border-default">{t('kpi.netSubtitle')}</span>
      </div>

      {/* Card 2: Cash */}
      <div className="bg-surface border border-border-default rounded-md p-md flex flex-col justify-between gap-xs shadow-[0_1px_2px_rgba(12,10,9,0.04)]">
        <div className="flex items-center justify-between gap-xs">
          <span className="text-xs font-semibold text-text-muted">{t('kpi.cash')}</span>
          <Money size={18} weight="regular" aria-hidden="true" className="text-success shrink-0" />
        </div>
        <MoneyAmount
          millimes={cashTotal}
          compact
          className="text-xl font-bold text-text-primary"
        />
        <span className="text-xs text-text-secondary">
          {t('kpi.cashCount', { count: cashCount })}
        </span>
      </div>

      {/* Card 3: Cheques */}
      <div className="bg-surface border border-border-default rounded-md p-md flex flex-col justify-between gap-xs shadow-[0_1px_2px_rgba(12,10,9,0.04)]">
        <div className="flex items-center justify-between gap-xs">
          <span className="text-xs font-semibold text-text-muted">{t('kpi.cheques')}</span>
          {chequePendingCount > 0 ? (
            <Badge variant="warning">
              {t('kpi.chequesPending', { count: chequePendingCount })}
            </Badge>
          ) : chequeBouncedCount > 0 ? (
            <Badge variant="danger">
              {t('kpi.chequesBouncedNote', { count: chequeBouncedCount })}
            </Badge>
          ) : null}
        </div>
        <MoneyAmount
          millimes={chequeTotal}
          compact
          className="text-xl font-bold text-text-primary"
        />
        <span className="text-xs text-text-secondary">
          {chequeDueThisPeriod > 0 ? (
            <span className="inline-flex items-center gap-1 flex-wrap">
              <MoneyAmount millimes={chequeDueThisPeriod} compact className="text-xs font-semibold text-warning" />
              <span>{t('kpi.chequesDueSoon', { amount: '' }).trim()}</span>
            </span>
          ) : chequeBouncedCount > 0 ? (
            <span className="text-danger font-medium">
              {t('kpi.chequesBouncedNote', { count: chequeBouncedCount })}
            </span>
          ) : (
            t('kpi.chequesPending', { count: chequePendingCount })
          )}
        </span>
      </div>

      {/* Card 4: Transfers & Card */}
      <div className="bg-surface border border-border-default rounded-md p-md flex flex-col justify-between gap-xs shadow-[0_1px_2px_rgba(12,10,9,0.04)]">
        <div className="flex items-center justify-between gap-xs">
          <span className="text-xs font-semibold text-text-muted">{t('kpi.transfers')}</span>
          <CreditCard size={18} weight="regular" aria-hidden="true" className="text-accent-navy shrink-0" />
        </div>
        <MoneyAmount
          millimes={transferCardTotal}
          compact
          className="text-xl font-bold text-text-primary"
        />
        <span className="text-xs text-text-secondary">
          {t('kpi.transfersCount', { count: transferCardCount })}
        </span>
      </div>
    </section>
  );
}
