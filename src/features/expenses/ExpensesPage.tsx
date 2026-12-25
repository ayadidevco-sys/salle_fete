import { useMemo, useState } from 'react';
import { DownloadSimple, MagnifyingGlass, Plus } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/features/auth/AuthContext';
import type { AppLang, Expense } from '@/types/database';
import { Button, ConfirmDialog, Select, Skeleton, useToast } from '@/components/ui';
import { exportToCsv } from '@/utils/csv';
import { millimesToTnd } from '@/utils/currency';
import { formatMonthYear, getLocalizedField } from '@/utils/i18nHelpers';
import { EXPENSE_CATEGORIES } from './expenses.schema';
import { useDeleteExpense, useExpensesWorkspace } from './useExpenses';
import { ExpenseKpiRow } from './components/ExpenseKpiRow';
import { ExpensesTable } from './components/ExpensesTable';
import { ExpenseFormModal } from './components/ExpenseFormModal';

function buildMonthOptions(): string[] {
  const options: string[] = [];
  const now = new Date();
  for (let offset = -6; offset <= 1; offset += 1) {
    const d = new Date(now.getFullYear(), now.getMonth() + offset, 1);
    options.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  }
  return options.reverse();
}

export function ExpensesPage() {
  const { t, i18n } = useTranslation(['expenses', 'common']);
  const lang: AppLang = i18n.language === 'ar' ? 'ar' : 'fr';
  const { appRole } = useAuth();
  const canEdit = appRole === 'admin';
  const { showToast } = useToast();

  const monthOptions = useMemo(() => buildMonthOptions(), []);
  const [selectedMonth, setSelectedMonth] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [hallFilter, setHallFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Expense | null>(null);

  const query = useExpensesWorkspace();
  const deleteExpense = useDeleteExpense();

  const allExpenses = query.data?.expenses ?? [];
  const halls = query.data?.halls ?? [];
  const bookings = query.data?.bookings ?? [];

  const periodExpenses = useMemo(() => {
    if (selectedMonth === 'all') return allExpenses;
    return allExpenses.filter((e) => e.expense_date.startsWith(selectedMonth));
  }, [allExpenses, selectedMonth]);

  const periodRevenueMillimes = useMemo(() => {
    return bookings
      .filter(
        (b) =>
          b.status !== 'CANCELLED' &&
          (selectedMonth === 'all' || b.event_date.startsWith(selectedMonth))
      )
      .reduce((sum, b) => sum + b.total_price_millimes, 0);
  }, [bookings, selectedMonth]);

  const filteredExpenses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return periodExpenses.filter((e) => {
      if (categoryFilter !== 'all' && e.category !== categoryFilter) return false;
      if (hallFilter === 'general' && e.hall_id !== null) return false;
      if (hallFilter !== 'all' && hallFilter !== 'general' && e.hall_id !== hallFilter) {
        return false;
      }
      if (!q) return true;
      return (
        e.label.toLowerCase().includes(q) ||
        (e.notes ?? '').toLowerCase().includes(q) ||
        (e.booking?.reference_code ?? '').toLowerCase().includes(q)
      );
    });
  }, [periodExpenses, categoryFilter, hallFilter, searchQuery]);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteExpense.mutateAsync({
        id: deleteTarget.id,
        receiptUrl: deleteTarget.receipt_url,
      });
      showToast(t('expenses:toasts.deleted'), 'success');
    } catch {
      showToast(t('common:errors.generic'), 'danger');
    } finally {
      setDeleteTarget(null);
    }
  };

  const handleExportCsv = () => {
    const headers = [
      t('expenses:table.date'),
      t('expenses:table.category'),
      t('expenses:table.label'),
      t('expenses:table.allocation'),
      t('expenses:table.method'),
      t('expenses:table.amount'),
    ];
    const rows = filteredExpenses.map((e) => [
      e.expense_date,
      t(`expenses:categories.${e.category}`),
      e.label,
      e.hall ? getLocalizedField(e.hall.name, e.hall.name_ar, lang) : t('expenses:filters.generalComplex'),
      e.payment_method,
      millimesToTnd(e.amount_millimes),
    ]);
    exportToCsv(`${t('expenses:csv.filename')}-${selectedMonth}.csv`, headers, rows);
    showToast(t('expenses:toasts.csvExported'), 'success');
  };

  return (
    <div className="flex flex-col gap-lg">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-sm">
        <h1 className="text-[22px] leading-[1.3] font-semibold text-text-primary whitespace-nowrap">
          {t('expenses:title')}
        </h1>

        <div className="flex flex-wrap items-center gap-sm">
          <div className="min-w-[160px]">
            <Select
              aria-label={t('expenses:periods.monthLabel')}
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              options={[
                { value: 'all', label: t('expenses:periods.all') },
                ...monthOptions.map((mk) => {
                  const [y, m] = mk.split('-');
                  return { value: mk, label: formatMonthYear(Number(y), Number(m), lang) };
                }),
              ]}
            />
          </div>

          <Button
            variant="secondary"
            startIcon={<DownloadSimple size={16} weight="regular" aria-hidden="true" />}
            disabled={filteredExpenses.length === 0}
            onClick={handleExportCsv}
          >
            {t('expenses:actions.exportCsv')}
          </Button>

          {canEdit && (
            <Button
              variant="primary"
              startIcon={<Plus size={16} weight="regular" aria-hidden="true" />}
              onClick={() => {
                setEditingExpense(null);
                setModalOpen(true);
              }}
            >
              {t('expenses:actions.add')}
            </Button>
          )}
        </div>
      </div>

      {/* KPI Row */}
      {query.isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-md">
          <Skeleton className="h-[112px] rounded-md" />
          <Skeleton className="h-[112px] rounded-md" />
          <Skeleton className="h-[112px] rounded-md" />
          <Skeleton className="h-[112px] rounded-md" />
        </div>
      ) : (
        <ExpenseKpiRow
          expenses={periodExpenses}
          periodRevenueMillimes={periodRevenueMillimes}
        />
      )}

      {/* Filter Strip */}
      <section className="bg-surface border border-border-default rounded-md p-md shadow-[0_1px_2px_rgba(12,10,9,0.04)] flex flex-wrap items-center gap-md">
        <div className="relative flex-1 min-w-[220px]">
          <MagnifyingGlass
            size={16}
            weight="regular"
            aria-hidden="true"
            className="text-text-muted absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t('expenses:filters.searchPlaceholder')}
            aria-label={t('expenses:filters.searchPlaceholder')}
            className="w-full ps-9 pe-3 py-sm min-h-10 rounded-sm border border-border-default bg-surface text-text-primary text-sm focus:border-accent-gold focus:outline-none focus:ring-1 focus:ring-accent-gold"
          />
        </div>

        <div className="min-w-[180px]">
          <Select
            aria-label={t('expenses:table.category')}
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            options={[
              { value: 'all', label: t('expenses:filters.allCategories') },
              ...EXPENSE_CATEGORIES.map((cat) => ({
                value: cat,
                label: t(`expenses:categories.${cat}`),
              })),
            ]}
          />
        </div>

        <div className="min-w-[180px]">
          <Select
            aria-label={t('expenses:table.allocation')}
            value={hallFilter}
            onChange={(e) => setHallFilter(e.target.value)}
            options={[
              { value: 'all', label: t('expenses:filters.allHalls') },
              { value: 'general', label: t('expenses:filters.generalComplex') },
              ...halls.map((h) => ({
                value: h.id,
                label: getLocalizedField(h.name, h.name_ar, lang),
              })),
            ]}
          />
        </div>
      </section>

      {/* Expenses Table */}
      {query.isLoading ? (
        <Skeleton className="h-[320px] rounded-md" />
      ) : (
        <ExpensesTable
          expenses={filteredExpenses}
          canEdit={canEdit}
          onEdit={(e) => {
            setEditingExpense(e);
            setModalOpen(true);
          }}
          onDelete={setDeleteTarget}
        />
      )}

      {/* Modal */}
      <ExpenseFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        editingExpense={editingExpense}
        halls={halls}
        bookings={bookings}
      />

      {/* Safe Delete Confirm Dialog */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void handleConfirmDelete()}
        isLoading={deleteExpense.isPending}
        title={t('expenses:deleteDialog.title')}
        description={t('expenses:deleteDialog.description', {
          label: deleteTarget?.label ?? '',
        })}
      />
    </div>
  );
}
