import { Broom, Lightning, Receipt, UsersThree } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { MoneyAmount } from '@/components/ui';
import type { EnrichedExpense } from '../useExpenses';

export interface ExpenseKpiRowProps {
  expenses: EnrichedExpense[];
  periodRevenueMillimes: number;
}

export function ExpenseKpiRow({ expenses, periodRevenueMillimes }: ExpenseKpiRowProps) {
  const { t } = useTranslation('expenses');

  let total = 0;
  let staffSecurity = 0;
  let cleanMaint = 0;
  let utilitiesOther = 0;

  for (const e of expenses) {
    total += e.amount_millimes;
    if (e.category === 'STAFF' || e.category === 'SECURITY') {
      staffSecurity += e.amount_millimes;
    } else if (e.category === 'CLEANING' || e.category === 'MAINTENANCE') {
      cleanMaint += e.amount_millimes;
    } else {
      utilitiesOther += e.amount_millimes;
    }
  }

  const pct = (part: number, whole: number) =>
    whole > 0 ? Math.round((part / whole) * 100) : 0;

  const revenueShare = pct(total, periodRevenueMillimes);

  return (
    <section
      aria-label={t('kpi.total')}
      className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-md items-stretch"
    >
      <div className="bg-primary text-on-primary border border-text-secondary rounded-md p-lg shadow-[0_1px_2px_rgba(12,10,9,0.08)] flex flex-col justify-between gap-sm">
        <div className="flex items-center justify-between gap-sm">
          <span className="text-xs font-semibold text-border-default">{t('kpi.total')}</span>
          <Receipt size={18} weight="regular" aria-hidden="true" className="text-accent-gold-border shrink-0" />
        </div>
        <MoneyAmount millimes={total} compact className="text-xl font-bold text-on-primary" />
        <span className="text-xs font-semibold text-accent-gold-border">
          {periodRevenueMillimes > 0
            ? t('kpi.totalShare', { pct: revenueShare })
            : t('table.count', { count: expenses.length })}
        </span>
      </div>

      <div className="bg-surface border border-border-default rounded-md p-lg shadow-[0_1px_2px_rgba(12,10,9,0.04)] flex flex-col justify-between gap-sm">
        <div className="flex items-center justify-between gap-sm">
          <span className="text-xs font-semibold text-text-secondary">{t('kpi.staffSecurity')}</span>
          <UsersThree size={18} weight="regular" aria-hidden="true" className="text-accent-gold shrink-0" />
        </div>
        <MoneyAmount millimes={staffSecurity} compact className="text-xl font-bold text-text-primary" />
        <span className="text-xs text-text-muted">
          {t('kpi.shareOfExpenses', { pct: pct(staffSecurity, total) })}
        </span>
      </div>

      <div className="bg-surface border border-border-default rounded-md p-lg shadow-[0_1px_2px_rgba(12,10,9,0.04)] flex flex-col justify-between gap-sm">
        <div className="flex items-center justify-between gap-sm">
          <span className="text-xs font-semibold text-text-secondary">{t('kpi.cleanMaintenance')}</span>
          <Broom size={18} weight="regular" aria-hidden="true" className="text-hall-emerald shrink-0" />
        </div>
        <MoneyAmount millimes={cleanMaint} compact className="text-xl font-bold text-text-primary" />
        <span className="text-xs text-text-muted">
          {t('kpi.shareOfExpenses', { pct: pct(cleanMaint, total) })}
        </span>
      </div>

      <div className="bg-surface border border-border-default rounded-md p-lg shadow-[0_1px_2px_rgba(12,10,9,0.04)] flex flex-col justify-between gap-sm">
        <div className="flex items-center justify-between gap-sm">
          <span className="text-xs font-semibold text-text-secondary">{t('kpi.utilitiesOther')}</span>
          <Lightning size={18} weight="regular" aria-hidden="true" className="text-accent-navy shrink-0" />
        </div>
        <MoneyAmount millimes={utilitiesOther} compact className="text-xl font-bold text-text-primary" />
        <span className="text-xs text-text-muted">
          {t('kpi.shareOfExpenses', { pct: pct(utilitiesOther, total) })}
        </span>
      </div>
    </section>
  );
}
