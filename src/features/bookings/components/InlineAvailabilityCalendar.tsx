import { useMemo, useState } from 'react';
import { CaretLeft, CaretRight } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import type { AppLang, BookingStatus, Holiday, Season, TimeSlot } from '@/types/database';
import { findSlotConflict } from '@/utils/slots';
import { isDateInSeason } from '@/utils/pricing';
import { formatMonthYear } from '@/utils/i18nHelpers';

export interface InlineAvailabilityCalendarProps {
  selectedDate: string;
  onSelectDate: (iso: string) => void;
  hallId: string;
  timeSlot: TimeSlot;
  excludeBookingId?: string;
  bookings: Array<{
    id: string;
    hall_id: string;
    event_date: string;
    time_slot: TimeSlot;
    status: BookingStatus;
  }>;
  seasons: Season[];
  holidays: Holiday[];
}

/**
 * Light calm availability date picker inside BookingFormModal (replaces v1 neon dark grid).
 * Highlights conflicting slots with muted crimson line-through and marks Holidays/High Season subtly.
 */
export function InlineAvailabilityCalendar({
  selectedDate,
  onSelectDate,
  hallId,
  timeSlot,
  excludeBookingId,
  bookings,
  seasons,
  holidays,
}: InlineAvailabilityCalendarProps) {
  const { t, i18n } = useTranslation(['bookings', 'calendar']);
  const lang: AppLang = i18n.language === 'ar' ? 'ar' : 'fr';
  const weekdays = t('calendar:weekdaysShort', { returnObjects: true }) as string[];

  const initialYear = /^\d{4}/.test(selectedDate)
    ? Number(selectedDate.slice(0, 4))
    : new Date().getFullYear();
  const initialMonth = /^\d{4}-\d{2}/.test(selectedDate)
    ? Number(selectedDate.slice(5, 7))
    : new Date().getMonth() + 1;

  const [viewYear, setViewYear] = useState(initialYear);
  const [viewMonth, setViewMonth] = useState(initialMonth);

  const shiftMonth = (delta: number) => {
    const dt = new Date(Date.UTC(viewYear, viewMonth - 1 + delta, 1));
    setViewYear(dt.getUTCFullYear());
    setViewMonth(dt.getUTCMonth() + 1);
  };

  const { startOffset, days } = useMemo(() => {
    const first = new Date(Date.UTC(viewYear, viewMonth - 1, 1));
    const offset = (first.getUTCDay() + 6) % 7;
    const total = new Date(Date.UTC(viewYear, viewMonth, 0)).getUTCDate();
    return {
      startOffset: offset,
      days: Array.from({ length: total }, (_, i) => i + 1),
    };
  }, [viewYear, viewMonth]);

  return (
    <div className="bg-canvas border border-border-default rounded-sm p-sm flex flex-col gap-sm">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-sm">
        <div className="inline-flex items-center gap-xs">
          <button
            type="button"
            onClick={() => shiftMonth(-1)}
            aria-label={t('calendar:prevMonth')}
            className="min-h-8 min-w-8 inline-flex items-center justify-center rounded-sm border border-border-default bg-surface hover:bg-muted text-text-secondary cursor-pointer"
          >
            <CaretLeft size={14} weight="regular" aria-hidden="true" className="rtl:scale-x-[-1]" />
          </button>
          <span className="text-xs font-semibold text-text-primary px-xs min-w-[115px] text-center">
            {formatMonthYear(viewYear, viewMonth, lang)}
          </span>
          <button
            type="button"
            onClick={() => shiftMonth(1)}
            aria-label={t('calendar:nextMonth')}
            className="min-h-8 min-w-8 inline-flex items-center justify-center rounded-sm border border-border-default bg-surface hover:bg-muted text-text-secondary cursor-pointer"
          >
            <CaretRight size={14} weight="regular" aria-hidden="true" className="rtl:scale-x-[-1]" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-md text-[11px] text-text-muted font-medium">
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-surface border border-border-default" aria-hidden="true" />
            {t('bookings:form.calendarLegendAvailable')}
          </span>
          <span className="inline-flex items-center gap-1 text-danger">
            <span className="line-through">{t('bookings:form.calendarLegendBooked')}</span>
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-accent-navy" aria-hidden="true" />
            {t('bookings:form.calendarLegendHoliday')}
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-accent-gold" aria-hidden="true" />
            {t('bookings:form.calendarLegendSeason')}
          </span>
        </div>
      </div>

      {/* Weekdays */}
      <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-text-muted">
        {weekdays.map((w) => (
          <span key={w}>{w}</span>
        ))}
      </div>

      {/* Days */}
      <div className="grid grid-cols-7 gap-1">
        {Array.from({ length: startOffset }).map((_, idx) => (
          <div key={`pad-${idx}`} className="h-9" />
        ))}
        {days.map((day) => {
          const iso = `${viewYear}-${String(viewMonth).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
          const md = `${String(viewMonth).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
          const isSelected = iso === selectedDate;
          const conflict = hallId
            ? findSlotConflict(bookings, {
                hallId,
                eventDate: iso,
                timeSlot,
                excludeBookingId,
              })
            : undefined;
          const isHoliday = holidays.some((h) =>
            h.is_recurring ? h.month_day === md : h.holiday_date === iso
          );
          const isHighSeason = seasons.some((s) =>
            isDateInSeason(viewMonth, day, {
              startMonth: s.start_month,
              startDay: s.start_day,
              endMonth: s.end_month,
              endDay: s.end_day,
              isActive: s.is_active,
            })
          );

          return (
            <button
              key={iso}
              type="button"
              onClick={() => onSelectDate(iso)}
              className={[
                'h-9 rounded-sm border relative flex items-center justify-center font-mono text-xs tabular-nums cursor-pointer',
                'transition-colors duration-150 ease-out motion-reduce:transition-none',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold',
                isSelected
                  ? 'bg-accent-gold-soft border-accent-gold ring-1 ring-accent-gold text-text-primary font-bold'
                  : conflict
                    ? 'bg-danger-soft/70 border-danger-border text-danger line-through'
                    : 'bg-surface border-border-subtle text-text-primary hover:border-accent-gold',
              ].join(' ')}
            >
              <span>{day}</span>
              {(isHoliday || isHighSeason) && (
                <span
                  aria-hidden="true"
                  className={[
                    'absolute top-1 end-1 w-1.5 h-1.5 rounded-full',
                    isHoliday ? 'bg-accent-navy' : 'bg-accent-gold',
                  ].join(' ')}
                />
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
