import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  CalendarCheck,
  CheckCircle,
  Clock,
  Moon,
  Sun,
  UserPlus,
  WarningCircle,
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import type {
  AppLang,
  BookingExtra,
  BookingStatus,
  Client,
  EventType,
  Hall,
  HallRateCard,
  Holiday,
  PaymentMethod,
  Season,
  TimeSlot,
} from '@/types/database';
import {
  Badge,
  Button,
  Input,
  Modal,
  MoneyAmount,
  Select,
  useToast,
} from '@/components/ui';
import { calculateHallPrice } from '@/utils/pricing';
import { millimesToTnd, tndToMillimes } from '@/utils/currency';
import { formatTunisianPhone } from '@/utils/phone';
import { findSlotConflict } from '@/utils/slots';
import { formatDateLocalized, getLocalizedField } from '@/utils/i18nHelpers';
import {
  bookingFormSchema,
  type BookingExtraInput,
  type BookingFormValues,
} from '../bookings.schema';
import { useSaveBooking, type EnrichedBooking } from '../useBookings';
import { BookingExtrasEditor } from './BookingExtrasEditor';
import { InlineAvailabilityCalendar } from './InlineAvailabilityCalendar';

export interface BookingFormModalProps {
  open: boolean;
  onClose: () => void;
  editingBooking: EnrichedBooking | null;
  editingExtras: BookingExtra[];
  preselectedDate?: string;
  preselectedHallId?: string;
  preselectedSlot?: TimeSlot;
  preselectedClientId?: string;
  halls: Hall[];
  rateCards: HallRateCard[];
  clients: Client[];
  bookings: EnrichedBooking[];
  seasons: Season[];
  holidays: Holiday[];
}

const EVENT_TYPES: EventType[] = [
  'WEDDING',
  'OUTIA',
  'ENGAGEMENT',
  'BIRTHDAY',
  'SEMINAR',
  'GALA',
  'OTHER',
];

const PAYMENT_METHODS: PaymentMethod[] = ['CASH', 'CHECK', 'TRANSFER', 'CARD'];

function todayIso(): string {
  const n = new Date();
  return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, '0')}-${String(n.getDate()).padStart(2, '0')}`;
}

export function BookingFormModal({
  open,
  onClose,
  editingBooking,
  editingExtras,
  preselectedDate,
  preselectedHallId,
  preselectedSlot,
  preselectedClientId,
  halls,
  rateCards,
  clients,
  bookings,
  seasons,
  holidays,
}: BookingFormModalProps) {
  const { t, i18n } = useTranslation(['bookings', 'common']);
  const lang: AppLang = i18n.language === 'ar' ? 'ar' : 'fr';
  const { showToast } = useToast();
  const saveBooking = useSaveBooking();
  const [serverError, setServerError] = useState<string | null>(null);

  const activeHalls = useMemo(
    () =>
      halls.filter(
        (h) => h.is_active || h.id === editingBooking?.hall_id
      ),
    [halls, editingBooking]
  );

  const defaultValues = useMemo<BookingFormValues>(() => {
    if (editingBooking) {
      return {
        clientMode: 'existing',
        client_id: editingBooking.client_id,
        newClient: { full_name: '', phone: '+216 ', secondary_phone: '', email: '', cin: '' },
        hall_id: editingBooking.hall_id,
        event_date: editingBooking.event_date,
        time_slot: editingBooking.time_slot,
        event_type: editingBooking.event_type,
        guest_count: editingBooking.guest_count,
        discountTnd: millimesToTnd(editingBooking.discount_millimes),
        discount_reason: editingBooking.discount_reason ?? '',
        notes: editingBooking.notes ?? '',
        extras: editingExtras.map((e) => ({
          label: e.label,
          quantity: e.quantity,
          unitPriceTnd: millimesToTnd(e.unit_price_millimes),
        })),
        depositTnd: 0,
        paymentMethod: 'CASH',
        check_number: '',
        bank_name: '',
        check_due_date: '',
      };
    }

    const validPreselectedHallId =
      preselectedHallId && activeHalls.some((h) => h.id === preselectedHallId)
        ? preselectedHallId
        : '';

    return {
      clientMode: preselectedClientId ? 'existing' : clients.length > 0 ? 'existing' : 'new',
      client_id: preselectedClientId ?? clients[0]?.id ?? '',
      newClient: { full_name: '', phone: '+216 ', secondary_phone: '', email: '', cin: '' },
      hall_id: validPreselectedHallId || activeHalls[0]?.id || '',
      event_date: preselectedDate || todayIso(),
      time_slot: preselectedSlot ?? 'NIGHT',
      event_type: 'WEDDING',
      guest_count: 250,
      discountTnd: 0,
      discount_reason: '',
      notes: '',
      extras: [],
      depositTnd: 0,
      paymentMethod: 'CASH',
      check_number: '',
      bank_name: '',
      check_due_date: '',
    };
  }, [
    editingBooking,
    editingExtras,
    preselectedClientId,
    preselectedHallId,
    preselectedDate,
    preselectedSlot,
    clients,
    activeHalls,
  ]);

  const form = useForm<BookingFormValues>({
    resolver: zodResolver(bookingFormSchema),
    defaultValues,
  });

  useEffect(() => {
    if (open) {
      form.reset(defaultValues);
      setServerError(null);
    }
  }, [open, defaultValues, form]);

  const clientMode = form.watch('clientMode');
  const hallId = form.watch('hall_id');
  const eventDate = form.watch('event_date');
  const timeSlot = form.watch('time_slot');
  const guestCount = form.watch('guest_count');
  const extras = form.watch('extras') as BookingExtraInput[];
  const discountTnd = form.watch('discountTnd') || 0;
  const depositTnd = form.watch('depositTnd') || 0;
  const paymentMethod = form.watch('paymentMethod');

  const selectedHall = activeHalls.find((h) => h.id === hallId) ?? null;

  const pricing = useMemo(() => {
    const hallRates = rateCards
      .filter((rc) => rc.hall_id === hallId)
      .map((rc) => ({
        tier: rc.tier,
        timeSlot: rc.time_slot,
        priceMillimes: rc.price_millimes,
      }));
    return calculateHallPrice({
      rateCards: hallRates,
      eventDate,
      timeSlot,
      seasons: seasons.map((s) => ({
        name: s.name,
        nameAr: s.name_ar,
        startMonth: s.start_month,
        startDay: s.start_day,
        endMonth: s.end_month,
        endDay: s.end_day,
        isActive: s.is_active,
      })),
      holidays: holidays.map((h) => ({
        name: h.name,
        nameAr: h.name_ar,
        holidayDate: h.holiday_date,
        monthDay: h.month_day,
        isRecurring: h.is_recurring,
      })),
    });
  }, [rateCards, hallId, eventDate, timeSlot, seasons, holidays]);

  const conflict = useMemo(() => {
    if (!hallId || !eventDate) return undefined;
    return findSlotConflict(bookings, {
      hallId,
      eventDate,
      timeSlot,
      excludeBookingId: editingBooking?.id,
    });
  }, [bookings, hallId, eventDate, timeSlot, editingBooking]);

  const extrasTotalMillimes = extras.reduce(
    (sum, e) => sum + e.quantity * tndToMillimes(e.unitPriceTnd),
    0
  );
  const grossTotalMillimes = pricing.basePriceMillimes + extrasTotalMillimes;
  const discountMillimes = tndToMillimes(discountTnd);
  const netTotalMillimes = Math.max(0, grossTotalMillimes - discountMillimes);

  // Reset discount to 0 if switching hall/slot/extras drops the tariff below the entered discount
  useEffect(() => {
    if (discountMillimes > grossTotalMillimes && discountTnd > 0) {
      form.setValue('discountTnd', 0);
    }
  }, [grossTotalMillimes, discountMillimes, discountTnd, form]);

  // Reset initial deposit to 0 if it is >= net total contract
  useEffect(() => {
    if (!editingBooking && depositTnd > 0 && tndToMillimes(depositTnd) >= netTotalMillimes) {
      form.setValue('depositTnd', 0);
    }
  }, [editingBooking, depositTnd, netTotalMillimes, form]);
  const depositMillimes = editingBooking
    ? editingBooking.total_paid_millimes
    : tndToMillimes(depositTnd);
  const remainingMillimes = Math.max(0, netTotalMillimes - depositMillimes);
  const resultingStatus: BookingStatus =
    depositMillimes > 0 ? 'CONFIRMED' : 'PENDING';

  const submitWithStatus = async (status: BookingStatus) => {
    setServerError(null);
    const valid = await form.trigger();
    if (!valid) return;

    const values = form.getValues();
    if (status !== 'CANCELLED' && conflict) {
      setServerError(
        t('bookings:form.slotConflictWarning', {
          hall: selectedHall ? getLocalizedField(selectedHall.name, selectedHall.name_ar, lang) : '—',
          date: eventDate,
          slot: t(`common:timeSlots.${conflict.time_slot}`),
        })
      );
      return;
    }

    try {
      const saved = await saveBooking.mutateAsync({
        values,
        appliedTier: pricing.appliedTier,
        basePriceMillimes: pricing.basePriceMillimes,
        status: status === 'DRAFT' ? 'DRAFT' : tndToMillimes(values.depositTnd) > 0 ? 'CONFIRMED' : 'PENDING',
        editingBookingId: editingBooking?.id,
      });
      showToast(
        editingBooking
          ? t('bookings:toasts.updated', { ref: saved.reference_code })
          : t('bookings:toasts.created', { ref: saved.reference_code }),
        'success'
      );
      onClose();
    } catch (err: unknown) {
      const message =
        typeof err === 'object' && err !== null && 'message' in err
          ? String((err as { message?: unknown }).message)
          : '';
      if (message.includes('BOOKING_SLOT_CONFLICT')) {
        setServerError(t('common:errors.slotConflict'));
      } else {
        setServerError(t('common:errors.generic'));
      }
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="xl"
      title={editingBooking ? `${t('bookings:editContract')} · ${editingBooking.reference_code}` : t('bookings:newContract')}
      subtitle={editingBooking ? t('bookings:editSubtitle') : t('bookings:createSubtitle')}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saveBooking.isPending}>
            {t('common:actions.cancel')}
          </Button>
          {!editingBooking && (
            <Button
              variant="secondary"
              onClick={() => void submitWithStatus('DRAFT')}
              isLoading={saveBooking.isPending}
            >
              {t('bookings:form.saveDraft')}
            </Button>
          )}
          <Button
            variant="primary"
            onClick={() => void submitWithStatus(editingBooking ? editingBooking.status : resultingStatus)}
            isLoading={saveBooking.isPending}
          >
            {editingBooking ? t('bookings:form.saveChanges') : t('bookings:form.validateContract')}
          </Button>
        </>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-lg items-start">
        {/* Left Column: 4 Numbered Form Cards */}
        <div className="lg:col-span-8 flex flex-col gap-md">
          {(serverError || conflict) && (
            <div
              role="alert"
              className="flex items-start gap-sm p-md rounded-sm bg-danger-soft border border-danger-border text-danger text-xs font-semibold"
            >
              <WarningCircle size={16} weight="fill" aria-hidden="true" className="shrink-0 mt-0.5" />
              <span>
                {serverError ??
                  t('bookings:form.slotConflictWarning', {
                    hall: selectedHall
                      ? getLocalizedField(selectedHall.name, selectedHall.name_ar, lang)
                      : '—',
                    date: eventDate,
                    slot: conflict ? t(`common:timeSlots.${conflict.time_slot}`) : '',
                  })}
              </span>
            </div>
          )}

          {/* Card 1: Client */}
          <div className="bg-surface border border-border-default rounded-md p-md flex flex-col gap-sm">
            <div className="flex flex-wrap items-center justify-between gap-sm">
              <h3 className="text-sm font-semibold text-text-primary">
                {t('bookings:form.sectionClient')}
              </h3>
              <Button
                variant="secondary"
                size="sm"
                startIcon={<UserPlus size={14} weight="regular" aria-hidden="true" />}
                onClick={() =>
                  form.setValue('clientMode', clientMode === 'existing' ? 'new' : 'existing')
                }
              >
                {clientMode === 'existing'
                  ? t('bookings:form.quickCreateClient')
                  : t('bookings:form.useExistingClient')}
              </Button>
            </div>

            {clientMode === 'existing' ? (
              <Select
                label={t('bookings:form.selectExistingClient')}
                required
                placeholder={t('bookings:form.selectClientPlaceholder')}
                value={form.watch('client_id') ?? ''}
                onChange={(e) => form.setValue('client_id', e.target.value, { shouldValidate: true })}
                error={
                  form.formState.errors.client_id
                    ? t('bookings:validation.clientRequired')
                    : undefined
                }
                options={clients.map((c) => ({
                  value: c.id,
                  label: `${c.full_name} — ${c.phone}${c.cin ? ` (${c.cin})` : ''}`,
                }))}
              />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-sm">
                <div className="sm:col-span-2">
                  <Input
                    label={t('bookings:form.fullName')}
                    required
                    {...form.register('newClient.full_name')}
                    error={
                      form.formState.errors.newClient?.full_name
                        ? t('bookings:validation.fullNameRequired')
                        : undefined
                    }
                  />
                </div>
                <Input
                  label={t('bookings:form.phone')}
                  required
                  type="tel"
                  dir="ltr"
                  mono
                  placeholder="+216 27 422 459"
                  {...form.register('newClient.phone', {
                    onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
                      e.target.value = formatTunisianPhone(e.target.value);
                    },
                  })}
                  error={
                    form.formState.errors.newClient?.phone
                      ? t('bookings:validation.phoneRequired')
                      : undefined
                  }
                />
                <Input
                  label={t('bookings:form.secondaryPhone')}
                  type="tel"
                  dir="ltr"
                  mono
                  placeholder="+216 22 000 000"
                  {...form.register('newClient.secondary_phone', {
                    onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
                      e.target.value = formatTunisianPhone(e.target.value);
                    },
                  })}
                />
                <Input
                  label={t('bookings:form.cin')}
                  type="text"
                  inputMode="numeric"
                  dir="ltr"
                  mono
                  placeholder="08412904"
                  maxLength={8}
                  {...form.register('newClient.cin', {
                    onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
                      e.target.value = e.target.value.replace(/\D/g, '').slice(0, 8);
                    },
                  })}
                  error={
                    form.formState.errors.newClient?.cin
                      ? t('bookings:validation.cinInvalid')
                      : undefined
                  }
                />
                <Input
                  label={t('bookings:form.email')}
                  type="email"
                  dir="ltr"
                  placeholder="client@email.tn"
                  {...form.register('newClient.email')}
                />
              </div>
            )}
          </div>

          {/* Card 2: Hall, Date & Slot */}
          <div className="bg-surface border border-border-default rounded-md p-md flex flex-col gap-md">
            <h3 className="text-sm font-semibold text-text-primary">
              {t('bookings:form.sectionHallDate')}
            </h3>

            {/* Hall Selector Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-sm">
              {activeHalls.map((h) => {
                const isSelected = h.id === hallId;
                const hallRates = rateCards
                  .filter((rc) => rc.hall_id === h.id)
                  .map((rc) => ({
                    tier: rc.tier,
                    timeSlot: rc.time_slot,
                    priceMillimes: rc.price_millimes,
                  }));
                const previewPrice = calculateHallPrice({
                  rateCards: hallRates,
                  eventDate,
                  timeSlot,
                  seasons: seasons.map((s) => ({
                    name: s.name,
                    nameAr: s.name_ar,
                    startMonth: s.start_month,
                    startDay: s.start_day,
                    endMonth: s.end_month,
                    endDay: s.end_day,
                    isActive: s.is_active,
                  })),
                  holidays: holidays.map((hol) => ({
                    name: hol.name,
                    nameAr: hol.name_ar,
                    holidayDate: hol.holiday_date,
                    monthDay: hol.month_day,
                    isRecurring: hol.is_recurring,
                  })),
                });

                return (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => form.setValue('hall_id', h.id, { shouldValidate: true })}
                    className={[
                      'p-3 rounded-sm border text-start flex items-center justify-between gap-sm cursor-pointer',
                      'transition-colors duration-150 ease-out motion-reduce:transition-none',
                      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold',
                      isSelected
                        ? 'bg-accent-gold-soft border-accent-gold ring-1 ring-accent-gold'
                        : 'bg-surface border-border-default hover:bg-muted',
                    ].join(' ')}
                  >
                    <div className="min-w-0">
                      <span className="flex items-center gap-xs text-xs font-semibold text-text-primary">
                        <span
                          aria-hidden="true"
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: h.color_hex }}
                        />
                        <span className="truncate">{getLocalizedField(h.name, h.name_ar, lang)}</span>
                      </span>
                      <span className="text-[11px] text-text-muted block mt-0.5">
                        {t('bookings:form.capacityMax', { count: h.capacity })}
                      </span>
                    </div>
                    <MoneyAmount
                      millimes={previewPrice.basePriceMillimes}
                      compact
                      className="text-xs font-semibold text-text-primary"
                    />
                  </button>
                );
              })}
            </div>

            {/* Time Slot Segmented Control */}
            <div className="grid grid-cols-3 gap-xs p-xs rounded-sm bg-muted border border-border-default">
              {(['DAY', 'NIGHT', 'FULL_DAY'] as TimeSlot[]).map((slot) => {
                const Icon = slot === 'DAY' ? Sun : slot === 'NIGHT' ? Moon : CalendarCheck;
                const active = timeSlot === slot;
                return (
                  <button
                    key={slot}
                    type="button"
                    aria-pressed={active}
                    onClick={() => form.setValue('time_slot', slot)}
                    className={[
                      'min-h-9 px-sm rounded-sm text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer',
                      active
                        ? 'bg-surface text-text-primary shadow-[0_1px_2px_rgba(12,10,9,0.04)]'
                        : 'text-text-secondary hover:text-text-primary',
                    ].join(' ')}
                  >
                    <Icon size={15} weight="regular" aria-hidden="true" />
                    <span className="truncate">{t(`common:timeSlots.${slot}`)}</span>
                  </button>
                );
              })}
            </div>

            {/* Calm Light Inline Availability Calendar */}
            <InlineAvailabilityCalendar
              selectedDate={eventDate}
              onSelectDate={(iso) => form.setValue('event_date', iso, { shouldValidate: true })}
              hallId={hallId}
              timeSlot={timeSlot}
              excludeBookingId={editingBooking?.id}
              bookings={bookings}
              seasons={seasons}
              holidays={holidays}
            />

            {/* Event Type & Guest Count */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-sm">
              <Select
                label={t('bookings:form.eventType')}
                required
                value={form.watch('event_type')}
                onChange={(e) => form.setValue('event_type', e.target.value as EventType)}
                options={EVENT_TYPES.map((et) => ({
                  value: et,
                  label: t(`common:eventTypes.${et}`),
                }))}
              />
              <Input
                label={t('bookings:form.guestCount')}
                type="number"
                required
                min={1}
                placeholder="1"
                mono
                value={guestCount === 0 ? '' : guestCount}
                onFocus={(e) => e.currentTarget.select()}
                onChange={(e) => {
                  const raw = e.target.value.replace(/^0+(?=\d)/, '');
                  e.target.value = raw;
                  form.setValue('guest_count', raw === '' ? 0 : Math.max(1, Number(raw) || 1), {
                    shouldValidate: true,
                  });
                }}
                onBlur={() => {
                  if (!guestCount || guestCount < 1) {
                    form.setValue('guest_count', 1, { shouldValidate: true });
                  }
                }}
                hint={
                  selectedHall && guestCount > selectedHall.capacity
                    ? t('bookings:form.overCapacityWarning', { max: selectedHall.capacity })
                    : selectedHall
                      ? t('bookings:form.capacityMax', { count: selectedHall.capacity })
                      : undefined
                }
              />
            </div>
          </div>

          {/* Card 3: Extras */}
          <BookingExtrasEditor
            extras={extras}
            onChange={(next) => form.setValue('extras', next)}
          />

          {/* Card 4: Initial Deposit (Create mode) & Notes */}
          <div className="bg-surface border border-border-default rounded-md p-md flex flex-col gap-sm">
            <h3 className="text-sm font-semibold text-text-primary">
              {t('bookings:form.sectionDeposit')}
            </h3>

            {!editingBooking && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-sm">
                  <Input
                    label={t('bookings:form.depositAmount')}
                    type="number"
                    min={0}
                    max={Math.max(0, (netTotalMillimes - 1) / 1000)}
                    step="0.5"
                    placeholder="0"
                    mono
                    value={depositTnd === 0 ? '' : depositTnd}
                    onFocus={(e) => e.currentTarget.select()}
                    onChange={(e) => {
                      const raw = e.target.value.replace(/^0+(?=\d)/, '');
                      const parsed = raw === '' ? 0 : Math.max(0, Number(raw) || 0);
                      if (parsed > 0 && tndToMillimes(parsed) >= netTotalMillimes) {
                        e.target.value = '';
                        form.setValue('depositTnd', 0);
                        return;
                      }
                      e.target.value = raw;
                      form.setValue('depositTnd', parsed);
                    }}
                  />
                  <Select
                    label={t('bookings:form.paymentMethod')}
                    value={paymentMethod}
                    onChange={(e) => form.setValue('paymentMethod', e.target.value as PaymentMethod)}
                    options={PAYMENT_METHODS.map((pm) => ({
                      value: pm,
                      label: t(`common:paymentMethods.${pm}`),
                    }))}
                  />
                </div>

                {depositTnd > 0 && paymentMethod === 'CHECK' && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-sm bg-muted p-sm rounded-sm border border-border-subtle">
                    <Input
                      label={t('bookings:form.checkNumber')}
                      required
                      dir="ltr"
                      mono
                      {...form.register('check_number')}
                      error={
                        form.formState.errors.check_number
                          ? t('bookings:validation.checkFieldsRequired')
                          : undefined
                      }
                    />
                    <Input
                      label={t('bookings:form.bankName')}
                      required
                      placeholder="BIAT, STB, Amen..."
                      {...form.register('bank_name')}
                    />
                    <Input
                      label={t('bookings:form.checkDueDate')}
                      type="date"
                      dir="ltr"
                      mono
                      {...form.register('check_due_date')}
                    />
                  </div>
                )}
              </>
            )}

            <div className="flex flex-col gap-1">
              <label htmlFor="booking-notes" className="text-xs font-semibold text-text-secondary">
                {t('bookings:form.notes')}
              </label>
              <textarea
                id="booking-notes"
                rows={3}
                placeholder={t('bookings:form.notesPlaceholder')}
                {...form.register('notes')}
                className="w-full rounded-sm border border-border-default bg-surface px-3 py-2 text-sm text-text-primary placeholder:text-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold focus:border-accent-gold"
              />
            </div>
          </div>
        </div>

        {/* Right Column: Sticky Financial Summary */}
        <aside className="lg:col-span-4 lg:sticky lg:top-0 min-w-0">
          <div className="bg-muted border border-border-default border-t-[3px] border-t-accent-gold rounded-md p-lg flex flex-col gap-md min-w-0">
            <div className="flex flex-col gap-xs min-w-0">
              <Badge
                variant={pricing.isHoliday ? 'navy' : pricing.isHighSeason ? 'gold' : 'neutral'}
                className="self-start max-w-full"
              >
                {pricing.matchedHolidayName
                  ? t(`common:rateTiers.${pricing.appliedTier}`)
                  : `${t(`common:rateTiers.${pricing.appliedTier}`)} · ${t(`common:timeSlots.${timeSlot}`)}`}
              </Badge>
              {pricing.matchedHolidayName && (
                <p className="text-xs font-medium text-accent-navy leading-snug break-words">
                  {getLocalizedField(pricing.matchedHolidayName.fr, pricing.matchedHolidayName.ar, lang)}
                </p>
              )}
              <p className="text-sm font-semibold text-text-primary mt-1 flex items-center gap-xs">
                <span
                  aria-hidden="true"
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: selectedHall?.color_hex ?? 'var(--color-hall-brass)' }}
                />
                <span>
                  {selectedHall
                    ? getLocalizedField(selectedHall.name, selectedHall.name_ar, lang)
                    : '—'}
                </span>
              </p>
              <p className="text-xs text-text-muted">
                {formatDateLocalized(eventDate, lang, { weekday: true })} · {t(`common:timeSlots.${timeSlot}`)}
              </p>
            </div>

            <div className="border-t border-border-default pt-md flex flex-col gap-sm text-sm">
              <div className="flex items-center justify-between gap-sm">
                <span className="text-text-secondary">{t('bookings:form.baseTariff')}</span>
                <MoneyAmount millimes={pricing.basePriceMillimes} compact className="font-semibold text-text-primary" />
              </div>
              <div className="flex items-center justify-between gap-sm">
                <span className="text-text-secondary">{t('bookings:form.extrasTotal')}</span>
                <MoneyAmount millimes={extrasTotalMillimes} compact className="font-semibold text-text-primary" />
              </div>
              <div className="pt-xs flex flex-col gap-xs">
                <Input
                  label={t('bookings:form.discountTnd')}
                  type="number"
                  min={0}
                  max={grossTotalMillimes / 1000}
                  step="10"
                  placeholder="0"
                  mono
                  value={discountTnd === 0 ? '' : discountTnd}
                  onFocus={(e) => e.currentTarget.select()}
                  onChange={(e) => {
                    const raw = e.target.value.replace(/^0+(?=\d)/, '');
                    const parsed = raw === '' ? 0 : Math.max(0, Number(raw) || 0);
                    if (tndToMillimes(parsed) > grossTotalMillimes) {
                      e.target.value = '';
                      form.setValue('discountTnd', 0);
                      return;
                    }
                    e.target.value = raw;
                    form.setValue('discountTnd', parsed);
                  }}
                />
                <input
                  type="text"
                  placeholder={t('bookings:form.discountReasonPlaceholder')}
                  {...form.register('discount_reason')}
                  className="w-full min-h-9 px-2.5 rounded-sm border border-border-default bg-surface text-xs text-text-primary placeholder:text-text-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold"
                />
              </div>
            </div>

            <div className="border-t border-border-default pt-md flex flex-col gap-sm">
              <div className="flex items-baseline justify-between gap-sm">
                <span className="text-sm font-semibold text-text-primary">
                  {t('bookings:form.netTotal')}
                </span>
                <MoneyAmount
                  millimes={netTotalMillimes}
                  compact
                  className="text-lg font-bold text-text-primary"
                />
              </div>
              <div className="flex items-center justify-between gap-sm text-xs bg-surface border border-border-subtle rounded-sm p-sm">
                <span className="text-text-muted">{t('bookings:form.initialDeposit')}</span>
                <MoneyAmount
                  millimes={depositMillimes}
                  compact
                  prefix={depositMillimes > 0 ? '- ' : ''}
                  className="font-semibold text-success"
                />
              </div>
              <div className="flex items-center justify-between gap-sm text-sm">
                <span className="font-semibold text-text-secondary">
                  {t('bookings:form.remainingDue')}
                </span>
                <MoneyAmount
                  millimes={remainingMillimes}
                  compact
                  className={remainingMillimes > 0 ? 'font-bold text-warning' : 'font-bold text-success'}
                />
              </div>
            </div>

            {!editingBooking && (
              <div className="pt-sm border-t border-border-subtle flex items-center justify-between text-xs">
                <span className="text-text-muted font-medium">
                  {t('bookings:form.resultingStatus')}
                </span>
                <Badge variant={resultingStatus === 'CONFIRMED' ? 'success' : 'warning'}>
                  {resultingStatus === 'CONFIRMED' ? (
                    <CheckCircle size={13} weight="fill" aria-hidden="true" />
                  ) : (
                    <Clock size={13} weight="fill" aria-hidden="true" />
                  )}
                  <span>{t(`common:bookingStatuses.${resultingStatus}`)}</span>
                </Badge>
              </div>
            )}
          </div>
        </aside>
      </div>
    </Modal>
  );
}
