import { useEffect, useMemo, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  ArrowsLeftRight,
  Bank,
  CreditCard,
  Money,
  WarningCircle,
} from '@phosphor-icons/react';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import type { PaymentMethod, PaymentTxType } from '@/types/database';
import { useAuth } from '@/features/auth/AuthContext';
import { Badge, Button, Input, Modal, MoneyAmount, Select, useToast } from '@/components/ui';
import { millimesToTnd } from '@/utils/currency';
import {
  paymentFormSchema,
  TUNISIAN_BANKS,
  type PaymentFormValues,
} from '../payments.schema';
import {
  isRefundExceedsPaidError,
  useRecordPayment,
  type EnrichedBookingSummary,
  type EnrichedPayment,
} from '../usePayments';

export interface PaymentFormModalProps {
  open: boolean;
  onClose: () => void;
  bookings: EnrichedBookingSummary[];
  initialBookingId?: string;
  initialTxType?: PaymentTxType;
  onRecorded?: (payment: EnrichedPayment) => void;
}

const METHOD_OPTIONS: Array<{
  value: PaymentMethod;
  icon: typeof Money;
}> = [
  { value: 'CASH', icon: Money },
  { value: 'CHECK', icon: Bank },
  { value: 'TRANSFER', icon: ArrowsLeftRight },
  { value: 'CARD', icon: CreditCard },
];

export function PaymentFormModal({
  open,
  onClose,
  bookings,
  initialBookingId,
  initialTxType = 'PAYMENT',
  onRecorded,
}: PaymentFormModalProps) {
  const { t } = useTranslation(['payments', 'common']);
  const { appRole } = useAuth();
  const isAdmin = appRole === 'admin';
  const { showToast } = useToast();
  const recordPayment = useRecordPayment();
  const [serverError, setServerError] = useState<string | null>(null);

  const today = new Date().toISOString().slice(0, 10);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    reset,
    formState: { errors },
  } = useForm<PaymentFormValues>({
    resolver: zodResolver(paymentFormSchema),
    defaultValues: {
      booking_id: initialBookingId ?? '',
      tx_type: initialTxType,
      amount_tnd: '',
      method: 'CASH',
      payment_date: today,
      check_number: '',
      bank_name: 'BIAT',
      check_due_date: today,
      check_status: 'PENDING',
      notes: '',
    },
  });

  const selectedBookingId = watch('booking_id');
  const txType = watch('tx_type');
  const method = watch('method');

  const eligibleBookings = useMemo(
    () =>
      bookings.filter((b) =>
        txType === 'PAYMENT'
          ? b.status === 'PENDING' || b.status === 'CONFIRMED'
          : b.status !== 'DRAFT' && b.status !== 'COMPLETED'
      ),
    [bookings, txType]
  );

  const selectedBooking = eligibleBookings.find((b) => b.id === selectedBookingId) ?? null;

  useEffect(() => {
    if (!open) return;
    setServerError(null);
    const pool = bookings.filter((b) =>
      initialTxType === 'PAYMENT'
        ? b.status === 'PENDING' || b.status === 'CONFIRMED'
        : b.status !== 'DRAFT' && b.status !== 'COMPLETED'
    );
    const defaultBooking =
      (initialBookingId ? pool.find((b) => b.id === initialBookingId) : null) ??
      pool.find((b) => b.balance_due_millimes > 0 && b.status !== 'CANCELLED') ??
      pool[0] ??
      null;

    const defaultAmt =
      defaultBooking && initialTxType === 'PAYMENT' && defaultBooking.balance_due_millimes > 0
        ? String(millimesToTnd(defaultBooking.balance_due_millimes))
        : '';

    reset({
      booking_id: defaultBooking?.id ?? '',
      tx_type: initialTxType,
      amount_tnd: defaultAmt,
      method: 'CASH',
      payment_date: today,
      check_number: '',
      bank_name: 'BIAT',
      check_due_date: today,
      check_status: 'PENDING',
      notes: '',
    });
  }, [open, initialBookingId, initialTxType, bookings, reset, today]);

  const handleBookingChange = (nextId: string) => {
    setValue('booking_id', nextId, { shouldValidate: true });
    setServerError(null);
    const match = bookings.find((b) => b.id === nextId);
    if (match && txType === 'PAYMENT' && match.balance_due_millimes > 0) {
      setValue('amount_tnd', String(millimesToTnd(match.balance_due_millimes)), {
        shouldValidate: true,
      });
    }
  };

  const onSubmit = async (values: PaymentFormValues) => {
    setServerError(null);
    try {
      const inserted = await recordPayment.mutateAsync(values);
      showToast(t('payments:toasts.created', { ref: inserted.receipt_number }), 'success');
      const bookingMatch = bookings.find((b) => b.id === inserted.booking_id) ?? null;
      onClose();
      onRecorded?.({ ...inserted, booking: bookingMatch });
    } catch (err) {
      if (isRefundExceedsPaidError(err)) {
        setServerError(t('payments:errors.refundExceedsPaid'));
      } else {
        setServerError(t('payments:errors.saveFailed'));
      }
    }
  };

  const resolveError = (msg?: string) => (msg ? t(msg) : undefined);

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="md"
      title={t('payments:modal.title')}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={recordPayment.isPending}>
            {t('common:actions.cancel')}
          </Button>
          <Button
            variant="primary"
            type="submit"
            form="payment-record-form"
            isLoading={recordPayment.isPending}
          >
            {recordPayment.isPending
              ? t('payments:modal.submitting')
              : t('payments:modal.submit')}
          </Button>
        </>
      }
    >
      <form
        id="payment-record-form"
        onSubmit={(e) => void handleSubmit(onSubmit)(e)}
        className="flex flex-col gap-md"
        noValidate
      >
        {serverError && (
          <div
            role="alert"
            className="flex items-start gap-sm p-sm rounded-sm bg-danger-soft border border-danger-border text-danger text-xs font-medium"
          >
            <WarningCircle size={18} weight="fill" aria-hidden="true" className="shrink-0 mt-0.5" />
            <span>{serverError}</span>
          </div>
        )}

        {/* Segmented Transaction Type Switch */}
        <div
          role="group"
          aria-label={t('payments:modal.txTypeAria')}
          className="grid grid-cols-2 gap-xs p-xs rounded-sm bg-muted border border-border-default"
        >
          <button
            type="button"
            onClick={() => {
              setValue('tx_type', 'PAYMENT');
              setServerError(null);
            }}
            className={[
              'px-sm py-xs min-h-10 rounded-sm text-xs font-semibold whitespace-nowrap cursor-pointer',
              'transition-colors duration-150 ease-out motion-reduce:transition-none',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold',
              txType === 'PAYMENT'
                ? 'bg-success text-on-success'
                : 'text-text-secondary hover:bg-surface hover:text-success',
            ].join(' ')}
          >
            {t('payments:modal.txPayment')}
          </button>
          <button
            type="button"
            onClick={() => {
              setValue('tx_type', 'REFUND');
              setServerError(null);
            }}
            className={[
              'px-sm py-xs min-h-10 rounded-sm text-xs font-semibold whitespace-nowrap cursor-pointer',
              'transition-colors duration-150 ease-out motion-reduce:transition-none',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold',
              txType === 'REFUND'
                ? 'bg-danger text-on-danger'
                : 'text-text-secondary hover:bg-surface hover:text-danger',
            ].join(' ')}
          >
            {t('payments:modal.txRefund')}
          </button>
        </div>

        {/* Contract Selector + Live Balance Pill */}
        <div className="flex flex-col gap-xs">
          <div className="flex flex-wrap items-center justify-between gap-sm">
            <label
              htmlFor="payment-booking-select"
              className="text-xs font-semibold text-text-secondary"
            >
              {t('payments:modal.contractLabel')} *
            </label>
            {selectedBooking && (
              <Badge
                variant={
                  txType === 'REFUND'
                    ? 'neutral'
                    : selectedBooking.balance_due_millimes > 0
                      ? 'warning'
                      : 'success'
                }
              >
                <span>
                  {txType === 'REFUND'
                    ? t('payments:modal.refundablePill')
                    : t('payments:modal.remainingPill')}
                </span>
                <MoneyAmount
                  millimes={
                    txType === 'REFUND'
                      ? Math.max(0, selectedBooking.total_paid_millimes)
                      : Math.max(0, selectedBooking.balance_due_millimes)
                  }
                  compact
                />
              </Badge>
            )}
          </div>
          <Select
            id="payment-booking-select"
            value={selectedBookingId}
            onChange={(e) => handleBookingChange(e.target.value)}
            placeholder={t('payments:modal.contractPlaceholder')}
            options={eligibleBookings.map((b) => ({
              value: b.id,
              label: `${b.reference_code} — ${b.client?.full_name ?? '—'}`,
            }))}
            error={resolveError(errors.booking_id?.message)}
          />
        </div>

        {/* Amount + Payment Date */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-md">
          <Input
            id="payment-amount-input"
            label={`${t('payments:modal.amountLabel')} *`}
            dir="ltr"
            inputMode="decimal"
            placeholder={t('payments:modal.amountPlaceholder')}
            className="font-mono font-semibold tabular-nums"
            error={resolveError(errors.amount_tnd?.message)}
            {...register('amount_tnd')}
          />
          <Input
            id="payment-date-input"
            type="date"
            label={`${t('payments:modal.dateLabel')} *`}
            className="font-mono"
            error={resolveError(errors.payment_date?.message)}
            {...register('payment_date')}
          />
        </div>

        {/* Payment Method Visual Pills */}
        <div className="flex flex-col gap-xs">
          <span className="text-xs font-semibold text-text-secondary">
            {t('payments:modal.methodLabel')} *
          </span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-xs">
            {METHOD_OPTIONS.map(({ value, icon: Icon }) => {
              const active = method === value;
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => setValue('method', value, { shouldValidate: true })}
                  className={[
                    'inline-flex items-center justify-center gap-xs px-sm py-sm min-h-10 rounded-sm border text-xs font-semibold whitespace-nowrap cursor-pointer',
                    'transition-colors duration-150 ease-out motion-reduce:transition-none',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold',
                    active
                      ? 'bg-accent-gold-soft border-accent-gold text-accent-gold'
                      : 'bg-surface border-border-default text-text-secondary hover:text-text-primary hover:bg-muted',
                  ].join(' ')}
                >
                  <Icon size={16} weight="regular" aria-hidden="true" />
                  <span>{t(`common:paymentMethods.${value}`)}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Conditional Cheque Details Box */}
        {method === 'CHECK' && (
          <div className="bg-muted border border-border-default rounded-md p-md flex flex-col gap-sm">
            <div className="flex items-center justify-between gap-sm">
              <span className="text-xs font-semibold text-text-primary">
                {t('payments:modal.chequeBoxTitle')}
              </span>
              <span className="font-mono text-xs text-text-muted">
                {t('payments:modal.chequeRegion')}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-sm">
              <Input
                id="payment-check-number"
                label={`${t('payments:modal.checkNumberLabel')} *`}
                dir="ltr"
                placeholder={t('payments:modal.checkNumberPlaceholder')}
                className="font-mono"
                error={resolveError(errors.check_number?.message)}
                {...register('check_number')}
              />
              <Select
                id="payment-check-bank"
                label={`${t('payments:modal.bankLabel')} *`}
                placeholder={t('payments:modal.bankPlaceholder')}
                options={TUNISIAN_BANKS.map((bank) => ({ value: bank, label: bank }))}
                error={resolveError(errors.bank_name?.message)}
                {...register('bank_name')}
              />
              <Input
                id="payment-check-due"
                type="date"
                label={`${t('payments:modal.dueDateLabel')} *`}
                className="font-mono"
                error={resolveError(errors.check_due_date?.message)}
                {...register('check_due_date')}
              />
              <Select
                id="payment-check-status"
                label={t('payments:modal.checkStatusLabel')}
                disabled={!isAdmin}
                options={
                  isAdmin
                    ? [
                        { value: 'PENDING', label: t('common:checkStatuses.PENDING') },
                        { value: 'CLEARED', label: t('common:checkStatuses.CLEARED') },
                      ]
                    : [{ value: 'PENDING', label: t('common:checkStatuses.PENDING') }]
                }
                {...register('check_status')}
              />
            </div>
          </div>
        )}

        {/* Notes */}
        <Input
          id="payment-notes-input"
          label={t('payments:modal.notesLabel')}
          placeholder={t('payments:modal.notesPlaceholder')}
          error={resolveError(errors.notes?.message)}
          {...register('notes')}
        />
      </form>
    </Modal>
  );
}
