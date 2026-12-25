import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Building, Check, Eye, FileText, Paperclip } from '@phosphor-icons/react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import type {
  AppLang,
  BookingWithBalance,
  Expense,
  Hall,
  PaymentMethod,
} from '@/types/database';
import { Button, Drawer, Input, Select, useToast } from '@/components/ui';
import { millimesToTnd } from '@/utils/currency';
import { getLocalizedField } from '@/utils/i18nHelpers';
import {
  ALLOWED_RECEIPT_TYPES,
  EXPENSE_CATEGORIES,
  expenseFormSchema,
  MAX_RAW_IMAGE_BYTES,
  MAX_RECEIPT_BYTES,
  type ExpenseFormValues,
} from '../expenses.schema';
import {
  compressReceiptFile,
  formatFileSize,
  type CompressReceiptResult,
} from '@/utils/compressReceipt';
import { getExpenseReceiptSignedUrl, useSaveExpense } from '../useExpenses';

function isImagePath(path: string): boolean {
  return /\.(jpe?g|png|webp)$/i.test(path.split('?')[0] ?? path);
}

export interface ExpenseFormModalProps {
  open: boolean;
  onClose: () => void;
  editingExpense: Expense | null;
  halls: Hall[];
  bookings: BookingWithBalance[];
}

const METHODS: PaymentMethod[] = ['CASH', 'CHECK', 'TRANSFER', 'CARD'];

export function ExpenseFormModal({
  open,
  onClose,
  editingExpense,
  halls,
  bookings,
}: ExpenseFormModalProps) {
  const { t, i18n } = useTranslation(['expenses', 'common']);
  const lang: AppLang = i18n.language === 'ar' ? 'ar' : 'fr';
  const { showToast } = useToast();
  const saveExpense = useSaveExpense();
  const isEdit = Boolean(editingExpense);

  const [receiptFile, setReceiptFile] = useState<File | null>(null);
  const [newPreviewUrl, setNewPreviewUrl] = useState<string | null>(null);
  const [existingSignedUrl, setExistingSignedUrl] = useState<string | null>(null);
  const [loadingExisting, setLoadingExisting] = useState(false);
  const [compressionInfo, setCompressionInfo] = useState<CompressReceiptResult | null>(null);
  const [isCompressing, setIsCompressing] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);

  const today = new Date().toISOString().slice(0, 10);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<ExpenseFormValues>({
    resolver: zodResolver(expenseFormSchema),
    defaultValues: {
      category: 'SECURITY',
      label: '',
      amount_tnd: '',
      payment_method: 'CASH',
      expense_date: today,
      hall_id: '',
      booking_id: '',
      notes: '',
    },
  });

  const selectedCategory = watch('category');
  const selectedMethod = watch('payment_method');

  useEffect(() => {
    if (!open) return;
    setReceiptFile(null);
    setNewPreviewUrl((prev) => {
      if (prev) URL.revokeObjectURL(prev);
      return null;
    });
    setExistingSignedUrl(null);
    setCompressionInfo(null);
    setIsCompressing(false);
    setFileError(null);
    reset({
      category: editingExpense?.category ?? 'SECURITY',
      label: editingExpense?.label ?? '',
      amount_tnd: editingExpense ? String(millimesToTnd(editingExpense.amount_millimes)) : '',
      payment_method: editingExpense?.payment_method ?? 'CASH',
      expense_date: editingExpense?.expense_date ?? today,
      hall_id: editingExpense?.hall_id ?? '',
      booking_id: editingExpense?.booking_id ?? '',
      notes: editingExpense?.notes ?? '',
    });

    if (editingExpense?.receipt_url) {
      let cancelled = false;
      setLoadingExisting(true);
      getExpenseReceiptSignedUrl(editingExpense.receipt_url)
        .then((url) => {
          if (!cancelled) setExistingSignedUrl(url);
        })
        .catch(() => {
          if (!cancelled) setExistingSignedUrl(null);
        })
        .finally(() => {
          if (!cancelled) setLoadingExisting(false);
        });
      return () => {
        cancelled = true;
      };
    }
    setLoadingExisting(false);
  }, [open, editingExpense, reset, today]);

  useEffect(() => {
    return () => {
      if (newPreviewUrl) URL.revokeObjectURL(newPreviewUrl);
    };
  }, [newPreviewUrl]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setFileError(null);
    setCompressionInfo(null);
    const file = e.target.files?.[0];
    if (!file) {
      setReceiptFile(null);
      return;
    }
    if (!ALLOWED_RECEIPT_TYPES.includes(file.type as (typeof ALLOWED_RECEIPT_TYPES)[number])) {
      setFileError(t('expenses:validation.fileTypeInvalid'));
      e.target.value = '';
      return;
    }
    const isImage = file.type.startsWith('image/');
    if (!isImage && file.size > MAX_RECEIPT_BYTES) {
      setFileError(t('expenses:validation.fileTooLarge'));
      e.target.value = '';
      return;
    }
    if (isImage && file.size > MAX_RAW_IMAGE_BYTES) {
      setFileError(t('expenses:validation.fileTooLarge'));
      e.target.value = '';
      return;
    }

    setIsCompressing(true);
    try {
      const result = await compressReceiptFile(file);
      if (result.finalBytes > MAX_RECEIPT_BYTES) {
        setFileError(t('expenses:validation.fileTooLarge'));
        setReceiptFile(null);
        e.target.value = '';
        return;
      }
      setReceiptFile(result.file);
      setCompressionInfo(result);
      setNewPreviewUrl((prev) => {
        if (prev) URL.revokeObjectURL(prev);
        return result.file.type.startsWith('image/')
          ? URL.createObjectURL(result.file)
          : null;
      });
    } catch {
      if (file.size > MAX_RECEIPT_BYTES) {
        setFileError(t('expenses:validation.fileTooLarge'));
        setReceiptFile(null);
        setNewPreviewUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return null;
        });
        e.target.value = '';
      } else {
        setReceiptFile(file);
        setCompressionInfo({
          file,
          originalBytes: file.size,
          finalBytes: file.size,
          compressed: false,
        });
        setNewPreviewUrl((prev) => {
          if (prev) URL.revokeObjectURL(prev);
          return file.type.startsWith('image/') ? URL.createObjectURL(file) : null;
        });
      }
    } finally {
      setIsCompressing(false);
    }
  };

  const onSubmit = async (values: ExpenseFormValues) => {
    try {
      await saveExpense.mutateAsync({
        values,
        editingId: editingExpense?.id,
        existingReceiptUrl: editingExpense?.receipt_url ?? null,
        receiptFile,
      });
      showToast(
        t(isEdit ? 'expenses:toasts.updated' : 'expenses:toasts.created'),
        'success'
      );
      onClose();
    } catch {
      showToast(t('expenses:toasts.saveFailed'), 'danger');
    }
  };

  const resolveError = (msg?: string) => (msg ? t(msg) : undefined);

  return (
    <Drawer
      open={open}
      onClose={onClose}
      size="md"
      title={isEdit ? t('expenses:modal.editTitle') : t('expenses:modal.createTitle')}
      subtitle={t('expenses:modal.subtitle')}
      footer={
        <div className="flex items-center justify-end gap-sm w-full">
          <Button variant="secondary" onClick={onClose} disabled={saveExpense.isPending}>
            {t('common:actions.cancel')}
          </Button>
          <Button
            variant="primary"
            type="submit"
            form="expense-form"
            disabled={isCompressing}
            isLoading={saveExpense.isPending || isCompressing}
            startIcon={<Check size={16} weight="regular" aria-hidden="true" />}
          >
            {saveExpense.isPending
              ? t('expenses:modal.saving')
              : isEdit
                ? t('expenses:modal.saveEdit')
                : t('expenses:modal.saveCreate')}
          </Button>
        </div>
      }
    >
      <form
        id="expense-form"
        onSubmit={(e) => void handleSubmit(onSubmit)(e)}
        className="flex flex-col gap-md"
        noValidate
      >
        {/* Category Pills */}
        <div className="flex flex-col gap-xs">
          <span className="text-xs font-semibold text-text-secondary">
            {t('expenses:modal.category')} *
          </span>
          <div role="radiogroup" aria-label={t('expenses:modal.category')} className="flex flex-wrap gap-xs">
            {EXPENSE_CATEGORIES.map((cat) => {
              const active = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setValue('category', cat)}
                  className={[
                    'px-sm py-1.5 rounded-full border text-xs font-semibold cursor-pointer',
                    'transition-colors duration-150 ease-out motion-reduce:transition-none',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold',
                    active
                      ? 'border-accent-gold bg-accent-gold-soft text-accent-gold'
                      : 'border-border-default bg-surface text-text-secondary hover:bg-muted',
                  ].join(' ')}
                >
                  {t(`expenses:categories.${cat}`)}
                </button>
              );
            })}
          </div>
        </div>

        {/* Amount + Date */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
          <Input
            id="expense-amount"
            label={`${t('expenses:modal.amount')} *`}
            dir="ltr"
            inputMode="decimal"
            placeholder={t('expenses:modal.amountPlaceholder')}
            className="font-mono font-semibold tabular-nums"
            error={resolveError(errors.amount_tnd?.message)}
            {...register('amount_tnd')}
          />
          <Input
            id="expense-date"
            type="date"
            label={`${t('expenses:modal.date')} *`}
            className="font-mono"
            error={resolveError(errors.expense_date?.message)}
            {...register('expense_date')}
          />
        </div>

        {/* Label */}
        <Input
          id="expense-label"
          label={`${t('expenses:modal.label')} *`}
          placeholder={t('expenses:modal.labelPlaceholder')}
          error={resolveError(errors.label?.message)}
          {...register('label')}
        />

        {/* Allocation Box */}
        <div className="bg-muted border border-border-subtle rounded-md p-md flex flex-col gap-sm">
          <div className="flex items-center gap-xs text-text-secondary">
            <Building size={15} weight="regular" aria-hidden="true" className="text-accent-gold" />
            <span className="text-xs font-semibold">{t('expenses:modal.allocationTitle')}</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
            <Select
              id="expense-hall"
              label={t('expenses:modal.hall')}
              options={[
                { value: '', label: t('expenses:filters.generalComplex') },
                ...halls.map((h) => ({
                  value: h.id,
                  label: getLocalizedField(h.name, h.name_ar, lang),
                })),
              ]}
              {...register('hall_id')}
            />
            <Select
              id="expense-booking"
              label={t('expenses:modal.contract')}
              options={[
                { value: '', label: t('expenses:modal.noContract') },
                ...bookings.map((b) => ({
                  value: b.id,
                  label: b.reference_code,
                })),
              ]}
              {...register('booking_id')}
            />
          </div>
        </div>

        {/* Payment Method Pills */}
        <div className="flex flex-col gap-xs">
          <span className="text-xs font-semibold text-text-secondary">
            {t('expenses:modal.method')}
          </span>
          <div
            role="radiogroup"
            aria-label={t('expenses:modal.method')}
            className="grid grid-cols-2 sm:grid-cols-4 gap-xs p-xs rounded-sm bg-muted border border-border-default"
          >
            {METHODS.map((m) => {
              const active = selectedMethod === m;
              return (
                <button
                  key={m}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => setValue('payment_method', m)}
                  className={[
                    'px-sm py-xs min-h-9 rounded-sm text-xs font-semibold whitespace-nowrap cursor-pointer',
                    active
                      ? 'bg-surface text-text-primary shadow-sm'
                      : 'text-text-secondary hover:text-text-primary',
                  ].join(' ')}
                >
                  {t(`common:paymentMethods.${m}`)}
                </button>
              );
            })}
          </div>
        </div>

        {/* Private Invoice Upload */}
        <div className="flex flex-col gap-xs">
          <label htmlFor="expense-receipt-file" className="text-xs font-semibold text-text-secondary">
            {t('expenses:modal.receipt')}
          </label>
          <div className="flex flex-col gap-xs p-sm rounded-sm border border-dashed border-border-default bg-canvas">
            <div className="flex items-center gap-xs text-xs text-text-muted">
              <Paperclip size={15} weight="regular" aria-hidden="true" />
              <span>{t('expenses:modal.receiptHint')}</span>
            </div>
            <input
              id="expense-receipt-file"
              type="file"
              accept=".pdf,image/jpeg,image/png,image/webp"
              onChange={(e) => void handleFileChange(e)}
              disabled={isCompressing}
              className="text-xs text-text-secondary file:me-3 file:py-1.5 file:px-3 file:rounded-sm file:border file:border-border-default file:bg-surface file:text-text-primary file:text-xs file:font-semibold hover:file:bg-muted cursor-pointer disabled:opacity-60"
            />
            {isCompressing && (
              <p className="text-xs text-text-muted font-medium">
                {t('expenses:modal.receiptCompressing')}
              </p>
            )}
            {!isCompressing && receiptFile && (
              <div className="flex flex-col gap-xs pt-xs">
                <p className="text-xs text-success font-medium">
                  {t('expenses:modal.receiptSelected')} {receiptFile.name}
                  {compressionInfo && compressionInfo.compressed ? (
                    <span dir="ltr" className="inline-block ms-1 font-mono tabular-nums">
                      ({formatFileSize(compressionInfo.originalBytes)} →{' '}
                      {formatFileSize(compressionInfo.finalBytes)}, -
                      {Math.round(
                        (1 - compressionInfo.finalBytes / compressionInfo.originalBytes) * 100
                      )}
                      %)
                    </span>
                  ) : compressionInfo ? (
                    <span dir="ltr" className="inline-block ms-1 font-mono tabular-nums">
                      ({formatFileSize(compressionInfo.finalBytes)})
                    </span>
                  ) : null}
                </p>
                {newPreviewUrl && (
                  <img
                    src={newPreviewUrl}
                    alt={receiptFile.name}
                    className="w-full max-h-48 object-contain rounded-sm border border-border-default bg-surface"
                  />
                )}
              </div>
            )}
            {!receiptFile && editingExpense?.receipt_url && (
              <div className="flex flex-col gap-sm pt-xs border-t border-border-subtle mt-xs">
                <div className="flex flex-wrap items-center justify-between gap-sm">
                  <span className="inline-flex items-center gap-xs text-xs text-accent-gold font-medium">
                    <FileText size={15} weight="regular" aria-hidden="true" />
                    <span>
                      {loadingExisting
                        ? t('expenses:modal.receiptLoading')
                        : t('expenses:modal.receiptExisting')}
                    </span>
                  </span>
                  {existingSignedUrl && (
                    <a
                      href={existingSignedUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-xs px-sm py-1 rounded-sm border border-border-default bg-surface text-xs font-semibold text-text-primary hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold"
                    >
                      <Eye size={14} weight="regular" aria-hidden="true" />
                      <span>{t('expenses:modal.receiptView')}</span>
                    </a>
                  )}
                </div>
                {existingSignedUrl && isImagePath(editingExpense.receipt_url) && (
                  <a
                    href={existingSignedUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="block rounded-sm overflow-hidden border border-border-default bg-surface hover:border-accent-gold transition-colors"
                  >
                    <img
                      src={existingSignedUrl}
                      alt={t('expenses:modal.receiptExisting')}
                      className="w-full max-h-56 object-contain"
                    />
                  </a>
                )}
              </div>
            )}
            {fileError && (
              <p role="alert" className="text-xs font-medium text-danger">
                {fileError}
              </p>
            )}
          </div>
        </div>

        {/* Notes */}
        <div className="flex flex-col gap-1">
          <label htmlFor="expense-notes" className="text-xs font-semibold text-text-secondary">
            {t('expenses:modal.notes')}
          </label>
          <textarea
            id="expense-notes"
            rows={2}
            placeholder={t('expenses:modal.notesPlaceholder')}
            className="w-full px-3 py-2 rounded-sm border border-border-default bg-surface text-text-primary text-sm resize-none focus:border-accent-gold focus:outline-none focus:ring-1 focus:ring-accent-gold"
            {...register('notes')}
          />
        </div>
      </form>
    </Drawer>
  );
}
