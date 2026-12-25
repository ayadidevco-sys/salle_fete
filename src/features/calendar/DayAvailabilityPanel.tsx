import { CalendarCheck, Moon, Star, Sun } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import type { AppLang, Hall, Holiday, TimeSlot } from '@/types/database';
import type { CalendarBooking } from './useCalendarData';
import { MoneyAmount } from '@/components/ui';
import { formatDateLocalized, getLocalizedField } from '@/utils/i18nHelpers';
import { useAuth } from '@/features/auth/AuthContext';

export interface DayAvailabilityPanelProps {
  selectedDate: string;
  halls: Hall[];
  holidays: Holiday[];
  dayBookings: CalendarBooking[];
}

export function DayAvailabilityPanel({
  selectedDate,
  halls,
  holidays,
  dayBookings,
}: DayAvailabilityPanelProps) {
  const { t, i18n } = useTranslation(['calendar', 'common']);
  const { appRole } = useAuth();
  const navigate = useNavigate();
  const lang: AppLang = i18n.language === 'ar' ? 'ar' : 'fr';
  const canBook = appRole === 'admin' || appRole === 'reception';

  const md = selectedDate.slice(5); // MM-DD
  const matchedHoliday = holidays.find((h) =>
    h.is_recurring ? h.month_day === md : h.holiday_date === selectedDate
  );

  const openBookingCreate = (hallId: string, slot: TimeSlot) => {
    const params = new URLSearchParams({
      action: 'new',
      date: selectedDate,
      hall: hallId,
      slot,
    });
    navigate(`/bookings?${params.toString()}`);
  };

  const openBookingDetail = (bookingId: string) => {
    const params = new URLSearchParams({ contract: bookingId });
    navigate(`/bookings?${params.toString()}`);
  };

  return (
    <aside
      aria-label={t('calendar:inspector.aria')}
      className="bg-surface border border-border-default rounded-md shadow-[0_1px_2px_rgba(12,10,9,0.04)] flex flex-col"
    >
      {/* Selected Date Header */}
      <header className="p-lg border-b border-border-subtle flex flex-col gap-sm">
        <div className="flex flex-wrap items-start justify-between gap-sm">
          <div>
            <span className="text-xs font-semibold text-text-muted block">
              {t('calendar:inspector.label')}
            </span>
            <h2 className="text-base font-semibold text-text-primary mt-0.5">
              {formatDateLocalized(selectedDate, lang, { weekday: true })}
            </h2>
          </div>
          {matchedHoliday && (
            <span className="inline-flex items-center gap-xs px-sm py-xs rounded-full bg-accent-navy-soft text-accent-navy border border-accent-navy-border text-xs font-semibold whitespace-nowrap">
              <Star size={14} weight="regular" aria-hidden="true" />
              <span>{getLocalizedField(matchedHoliday.name, matchedHoliday.name_ar, lang)}</span>
            </span>
          )}
        </div>
      </header>

      {/* Per-Hall Availability Cards */}
      <div className="p-md flex flex-col gap-md">
        {halls.length === 0 && (
          <p className="text-sm text-text-muted text-center py-lg">
            {t('calendar:inspector.emptyHalls')}
          </p>
        )}

        {halls.map((hall) => {
          const hallBookings = dayBookings.filter((b) => b.hall_id === hall.id);
          const fullDayBooking = hallBookings.find((b) => b.time_slot === 'FULL_DAY');
          const dayBooking = hallBookings.find((b) => b.time_slot === 'DAY');
          const nightBooking = hallBookings.find((b) => b.time_slot === 'NIGHT');

          return (
            <article
              key={hall.id}
              className="bg-surface border border-border-default rounded-sm overflow-hidden flex"
            >
              <div
                aria-hidden="true"
                className="w-1.5 shrink-0"
                style={{ backgroundColor: hall.color_hex }}
              />
              <div className="flex-1 min-w-0 p-md flex flex-col gap-sm">
                <header className="flex items-center justify-between gap-sm">
                  <h3 className="text-xs font-semibold text-text-primary truncate">
                    {getLocalizedField(hall.name, hall.name_ar, lang)}
                  </h3>
                  <span className="font-mono text-xs text-text-muted tabular-nums whitespace-nowrap shrink-0">
                    {t('calendar:inspector.guestsShort', { count: hall.capacity })}
                  </span>
                </header>

                {fullDayBooking ? (
                  <div className="flex items-start justify-between gap-sm bg-accent-navy-soft p-sm rounded-sm border border-accent-navy-border">
                    <div className="min-w-0 space-y-0.5">
                      <span className="inline-flex items-center gap-xs text-xs font-semibold text-accent-navy">
                        <CalendarCheck size={16} weight="regular" aria-hidden="true" className="shrink-0" />
                        <span className="truncate">
                          {t('common:timeSlots.FULL_DAY')} · {fullDayBooking.client_name}
                        </span>
                      </span>
                      <p className="text-xs text-text-secondary flex flex-wrap items-center gap-1">
                        <span>{t(`common:eventTypes.${fullDayBooking.event_type}`)}</span>
                        <span aria-hidden="true">·</span>
                        <MoneyAmount
                          millimes={fullDayBooking.total_price_millimes}
                          compact
                          className="text-text-primary font-semibold"
                        />
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => openBookingDetail(fullDayBooking.id)}
                      className="text-xs font-semibold text-accent-navy hover:underline whitespace-nowrap cursor-pointer shrink-0"
                    >
                      {t('calendar:inspector.viewContract')}
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col divide-y divide-border-subtle border-t border-border-subtle pt-xs">
                    {/* DAY Slot */}
                    <SlotRow
                      slot="DAY"
                      booking={dayBooking}
                      canBook={canBook}
                      onReserve={() => openBookingCreate(hall.id, 'DAY')}
                      onView={(id) => openBookingDetail(id)}
                    />
                    {/* NIGHT Slot */}
                    <SlotRow
                      slot="NIGHT"
                      booking={nightBooking}
                      canBook={canBook}
                      onReserve={() => openBookingCreate(hall.id, 'NIGHT')}
                      onView={(id) => openBookingDetail(id)}
                    />
                  </div>
                )}
              </div>
            </article>
          );
        })}
      </div>
    </aside>
  );
}

interface SlotRowProps {
  slot: 'DAY' | 'NIGHT';
  booking?: CalendarBooking;
  canBook: boolean;
  onReserve: () => void;
  onView: (bookingId: string) => void;
}

function SlotRow({ slot, booking, canBook, onReserve, onView }: SlotRowProps) {
  const { t } = useTranslation(['calendar', 'common']);
  const Icon = slot === 'DAY' ? Sun : Moon;
  const iconColor = slot === 'DAY' ? 'text-accent-gold' : 'text-text-primary';

  if (booking) {
    return (
      <div className="py-2 flex items-start justify-between gap-sm">
        <div className="min-w-0 space-y-0.5">
          <span className="inline-flex items-center gap-xs text-xs font-semibold text-text-primary">
            <Icon size={16} weight="regular" aria-hidden="true" className={[iconColor, 'shrink-0'].join(' ')} />
            <span className="truncate">
              {t(`common:timeSlots.${slot}`)} · {booking.client_name}
            </span>
          </span>
          <p className="text-xs text-text-muted flex flex-wrap items-center gap-1">
            <span>{t(`common:eventTypes.${booking.event_type}`)}</span>
            <span aria-hidden="true">·</span>
            <MoneyAmount
              millimes={booking.total_price_millimes}
              compact
              className="text-text-primary font-semibold"
            />
          </p>
        </div>
        <button
          type="button"
          onClick={() => onView(booking.id)}
          className="text-xs font-semibold text-accent-gold hover:text-accent-gold-hover whitespace-nowrap cursor-pointer shrink-0 py-0.5"
        >
          {t('calendar:inspector.viewContract')}
        </button>
      </div>
    );
  }

  return (
    <div className="py-2 flex items-center justify-between gap-sm">
      <span className="inline-flex items-center gap-xs text-xs font-semibold text-text-secondary">
        <Icon size={16} weight="regular" aria-hidden="true" className={slot === 'DAY' ? 'text-accent-gold' : 'text-text-muted'} />
        <span>{t(`common:timeSlots.${slot}`)}</span>
        <span className="text-success">· {t('calendar:inspector.available')}</span>
      </span>
      {canBook && (
        <button
          type="button"
          onClick={onReserve}
          className="px-sm py-xs rounded-sm bg-accent-gold text-on-accent-gold hover:bg-accent-gold-hover text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors duration-150 ease-out motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold"
        >
          {t('calendar:inspector.reserve')}
        </button>
      )}
    </div>
  );
}
