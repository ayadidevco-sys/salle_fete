import { Paperclip, PencilSimple, Trash, Wrench } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import type { AppLang, ExpenseCategory } from '@/types/database';
import { Badge, BiDiText, EmptyState, MoneyAmount, useToast } from '@/components/ui';
import { formatDateLocalized, getLocalizedField } from '@/utils/i18nHelpers';
import { getExpenseReceiptSignedUrl, type EnrichedExpense } from '../useExpenses';

export interface ExpensesTableProps {
  expenses: EnrichedExpense[];
  canEdit: boolean;
  onEdit: (expense: EnrichedExpense) => void;
  onDelete: (expense: EnrichedExpense) => void;
}

function getCategoryBadgeVariant(cat: ExpenseCategory): 'gold' | 'success' | 'navy' | 'neutral' {
  if (cat === 'STAFF' || cat === 'SECURITY') return 'gold';
  if (cat === 'CLEANING' || cat === 'MAINTENANCE') return 'success';
  if (cat === 'UTILITIES' || cat === 'CATERING' || cat === 'DECOR') return 'navy';
  return 'neutral';
}

export function ExpensesTable({ expenses, canEdit, onEdit, onDelete }: ExpensesTableProps) {
  const { t, i18n } = useTranslation(['expenses', 'common']);
  const lang: AppLang = i18n.language === 'ar' ? 'ar' : 'fr';
  const { showToast } = useToast();

  const handleOpenReceipt = async (path: string) => {
    try {
      const signedUrl = await getExpenseReceiptSignedUrl(path);
      window.open(signedUrl, '_blank', 'noopener,noreferrer');
    } catch {
      showToast(t('expenses:toasts.receiptError'), 'danger');
    }
  };

  if (expenses.length === 0) {
    return (
      <div className="bg-surface border border-border-default rounded-md p-xl shadow-[0_1px_2px_rgba(12,10,9,0.04)]">
        <EmptyState
          title={t('expenses:table.emptyTitle')}
          description={t('expenses:table.emptyDescription')}
        />
      </div>
    );
  }

  return (
    <section className="bg-surface border border-border-default rounded-md p-lg shadow-[0_1px_2px_rgba(12,10,9,0.04)] flex flex-col gap-md">
      <header className="flex flex-wrap items-center justify-between gap-sm pb-md border-b border-border-subtle">
        <div className="flex items-center gap-sm">
          <Wrench size={20} weight="regular" aria-hidden="true" className="text-accent-gold" />
          <div>
            <h2 className="text-base font-semibold text-text-primary">
              {t('expenses:table.title')}
            </h2>
            <p className="text-xs text-text-secondary">{t('expenses:table.subtitle')}</p>
          </div>
        </div>
        <span className="px-sm py-xs rounded-full bg-muted border border-border-default font-mono text-xs font-semibold text-text-secondary tabular-nums">
          {t('expenses:table.count', { count: expenses.length })}
        </span>
      </header>

      <div className="overflow-x-auto">
        <table className="w-full text-start border-collapse">
          <thead>
            <tr className="bg-muted border-b border-border-default text-xs font-semibold uppercase tracking-wider text-text-muted">
              <th className="py-sm px-md text-start whitespace-nowrap">{t('expenses:table.date')}</th>
              <th className="py-sm px-md text-start whitespace-nowrap">{t('expenses:table.category')}</th>
              <th className="py-sm px-md text-start whitespace-nowrap">{t('expenses:table.label')}</th>
              <th className="py-sm px-md text-start whitespace-nowrap">{t('expenses:table.allocation')}</th>
              <th className="py-sm px-md text-start whitespace-nowrap">{t('expenses:table.method')}</th>
              <th className="py-sm px-md text-end whitespace-nowrap">{t('expenses:table.amount')}</th>
              <th className="py-sm px-md text-end whitespace-nowrap">{t('expenses:table.actions')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-subtle">
            {expenses.map((e) => (
              <tr key={e.id} className="hover:bg-canvas">
                <td className="py-md px-md whitespace-nowrap">
                  <BiDiText className="text-xs text-text-secondary">
                    {formatDateLocalized(e.expense_date, lang, { short: true })}
                  </BiDiText>
                </td>
                <td className="py-md px-md whitespace-nowrap">
                  <Badge variant={getCategoryBadgeVariant(e.category)}>
                    {t(`expenses:categories.${e.category}`)}
                  </Badge>
                </td>
                <td className="py-md px-md">
                  <div className="flex flex-col gap-0.5 min-w-[180px]">
                    <div className="flex items-center gap-xs">
                      <span className="text-xs font-semibold text-text-primary">{e.label}</span>
                      {e.receipt_url && (
                        <button
                          type="button"
                          onClick={() => void handleOpenReceipt(e.receipt_url!)}
                          title={t('expenses:actions.downloadReceipt')}
                          aria-label={t('expenses:actions.downloadReceipt')}
                          className="inline-flex items-center justify-center w-6 h-6 rounded-sm text-accent-gold hover:bg-accent-gold-soft cursor-pointer"
                        >
                          <Paperclip size={14} weight="regular" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                    {e.notes && <span className="text-xs text-text-muted truncate max-w-[260px]">{e.notes}</span>}
                  </div>
                </td>
                <td className="py-md px-md">
                  <div className="flex flex-wrap items-center gap-xs">
                    <span className="inline-flex items-center gap-xs text-xs font-medium text-text-primary whitespace-nowrap">
                      <span
                        aria-hidden="true"
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: e.hall?.color_hex ?? 'var(--color-text-muted)' }}
                      />
                      <span>
                        {e.hall
                          ? getLocalizedField(e.hall.name, e.hall.name_ar, lang)
                          : t('expenses:filters.generalComplex')}
                      </span>
                    </span>
                    {e.booking && (
                      <Link
                        to={`/bookings?contract=${e.booking.id}`}
                        className="px-xs py-0.5 rounded-sm bg-muted border border-border-default hover:border-accent-gold text-xs text-accent-gold whitespace-nowrap"
                      >
                        <BiDiText>{e.booking.reference_code}</BiDiText>
                      </Link>
                    )}
                  </div>
                </td>
                <td className="py-md px-md text-xs text-text-secondary whitespace-nowrap">
                  {t(`common:paymentMethods.${e.payment_method}`)}
                </td>
                <td className="py-md px-md text-end whitespace-nowrap">
                  <MoneyAmount millimes={e.amount_millimes} className="text-sm font-semibold text-text-primary" />
                </td>
                <td className="py-md px-md text-end whitespace-nowrap">
                  {canEdit && (
                    <div className="inline-flex items-center gap-xs">
                      <button
                        type="button"
                        onClick={() => onEdit(e)}
                        aria-label={t('common:actions.edit')}
                        className="w-9 h-9 inline-flex items-center justify-center rounded-sm bg-surface border border-border-default text-text-secondary hover:text-text-primary hover:bg-muted cursor-pointer"
                      >
                        <PencilSimple size={15} weight="regular" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(e)}
                        aria-label={t('common:actions.delete')}
                        className="w-9 h-9 inline-flex items-center justify-center rounded-sm bg-surface border border-border-default text-text-muted hover:text-danger hover:bg-danger-soft cursor-pointer"
                      >
                        <Trash size={15} weight="regular" aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
