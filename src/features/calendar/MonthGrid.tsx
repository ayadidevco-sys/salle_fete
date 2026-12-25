import { CalendarCheck, Moon, Sun } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import type { AppLang, Hall, Holiday, Season, TimeSlot } from '@/types/database';
import type { CalendarBooking } from './useCalendarData';
import { isDateInSeason } from '@/utils/pricing';
import { getLocalizedField } from '@/utils/i18nHelpers';

export interface MonthGridProps {
  year: number;
  month1Based: number;
  todayIso: string;
  selectedDate: string;
  onSelectDate: (isoDate: string) => void;
  halls: Hall[];
  visibleHallIds: Set<string>;
  seasons: Season[];
  holidays: Holiday[];
  bookingsByDate: Map<string, CalendarBooking[]>;
}

function getSlotIcon(slot: TimeSlot) {
  if (slot === 'DAY') return <Sun size={12} weight="regular" aria-hidden="true" className="shrink-0" />;
  if (slot === 'NIGHT') return <Moon size={12} weight="regular" aria-hidden="true" className="shrink-0" />;
  return <CalendarCheck size={12} weight="regular" aria-hidden="true" className="shrink-0" />;
}

function getShortName(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  return parts.slice(-2).join(' ') || fullName;
}

export function MonthGrid({
  year,
  month1Based,
  todayIso,
  selectedDate,
  onSelectDate,
  halls,
  visibleHallIds,
  seasons,
  holidays,
  bookingsByDate,
}: MonthGridProps) {
  const { t, i18n } = useTranslation('calendar');
  const lang: AppLang = i18n.language === 'ar' ? 'ar' : 'fr';
  const weekdays = t('weekdaysShort', { returnObjects: true }) as string[];

  const hallMap = new Map<string, Hall>(halls.map((h) => [h.id, h]));

  const firstDayUtc = new Date(Date.UTC(year, month1Based - 1, 1));
  const startOffset = (firstDayUtc.getUTCDay() + 6) % 7; // Monday = 0
  const daysInMonth = new Date(Date.UTC(year, month1Based, 0)).getUTCDate();
  const prevMonthDays = new Date(Date.UTC(year, month1Based - 1, 0)).getUTCDate();

  const totalCells = Math.ceil((startOffset + daysInMonth) / 7) * 7;
  const cells: Array<{ iso: string; day: number; month: number; inCurrentMonth: boolean }> = [];

  for (let i = 0; i < totalCells; i += 1) {
    if (i < startOffset) {
      const day = prevMonthDays - startOffset + i + 1;
      const pm = month1Based === 1 ? 12 : month1Based - 1;
      const py = month1Based === 1 ? year - 1 : year;
      cells.push({
        iso: `${py}-${String(pm).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
        day,
        month: pm,
        inCurrentMonth: false,
      });
    } else if (i < startOffset + daysInMonth) {
      const day = i - startOffset + 1;
      cells.push({
        iso: `${year}-${String(month1Based).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
        day,
        month: month1Based,
        inCurrentMonth: true,
      });
    } else {
      const day = i - (startOffset + daysInMonth) + 1;
      const nm = month1Based === 12 ? 1 : month1Based + 1;
      const ny = month1Based === 12 ? year + 1 : year;
      cells.push({
        iso: `${ny}-${String(nm).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
        day,
        month: nm,
        inCurrentMonth: false,
      });
    }
  }

  return (
    <div className="bg-surface border border-border-default rounded-md shadow-[0_1px_2px_rgba(12,10,9,0.04)] overflow-hidden">
      {/* Weekday Header (Mon - Sun) */}
      <div className="grid grid-cols-7 bg-muted border-b border-border-default">
        {weekdays.map((label, idx) => (
          <div
            key={label}
            className={[
              'px-xs sm:px-sm py-sm text-center',
              idx < 6 ? 'border-e border-border-subtle' : '',
            ].join(' ')}
          >
            <span
              className={[
                'text-xs font-semibold',
                idx >= 4 ? 'text-text-primary' : 'text-text-muted',
              ].join(' ')}
            >
              {label}
            </span>
          </div>
        ))}
      </div>

      {/* Days Grid */}
      <div className="grid grid-cols-7">
        {cells.map((cell, index) => {
          const isEndOfRow = (index + 1) % 7 === 0;
          const isSelected = cell.iso === selectedDate;
          const isToday = cell.iso === todayIso;
          const monthDay = `${String(cell.month).padStart(2, '0')}-${String(cell.day).padStart(2, '0')}`;

          const holiday = holidays.find((h) =>
            h.is_recurring ? h.month_day === monthDay : h.holiday_date === cell.iso
          );
          const isHighSeason =
            cell.inCurrentMonth &&
            seasons.some((s) =>
              isDateInSeason(cell.month, cell.day, {
                startMonth: s.start_month,
                startDay: s.start_day,
                endMonth: s.end_month,
                endDay: s.end_day,
                isActive: s.is_active,
              })
            );

          const dayBookings = (bookingsByDate.get(cell.iso) ?? []).filter((b) =>
            visibleHallIds.has(b.hall_id)
          );

          return (
            <button
              key={cell.iso}
              type="button"
              onClick={() => onSelectDate(cell.iso)}
              aria-pressed={isSelected}
              className={[
                'min-h-[88px] sm:min-h-[96px] p-1 sm:p-1.5 flex flex-col items-stretch gap-1 text-start align-top cursor-pointer',
                'border-b border-border-subtle transition-colors duration-150 ease-out motion-reduce:transition-none',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent-gold',
                !isEndOfRow ? 'border-e border-border-subtle' : '',
                isSelected
                  ? 'bg-accent-gold-soft ring-2 ring-inset ring-accent-gold'
                  : cell.inCurrentMonth
                    ? 'bg-surface hover:bg-muted/60'
                    : 'bg-canvas text-text-muted',
                isHighSeason ? 'border-t-2 border-t-accent-navy' : '',
              ].join(' ')}
            >
              <div className="flex items-center justify-between gap-1 w-full">
                <span
                  dir="ltr"
                  className={[
                    'font-mono text-xs tabular-nums inline-flex items-center justify-center rounded-sm',
                    isToday
                      ? 'bg-accent-gold text-on-accent-gold px-1.5 py-0.5 font-semibold'
                      : isSelected
                        ? 'text-text-primary font-bold'
                        : cell.inCurrentMonth
                          ? 'text-text-primary font-semibold'
                          : 'text-text-muted',
                  ].join(' ')}
                >
                  {cell.day}
                </span>
                {holiday && (
                  <span
                    title={getLocalizedField(holiday.name, holiday.name_ar, lang)}
                    aria-label={getLocalizedField(holiday.name, holiday.name_ar, lang)}
                    className="w-2 h-2 rounded-full bg-accent-navy shrink-0"
                  />
                )}
              </div>

              <div className="flex flex-col gap-0.5 w-full min-w-0">
                {dayBookings.slice(0, 3).map((booking) => {
                  const hall = hallMap.get(booking.hall_id);
                  const hallColor = hall?.color_hex ?? 'var(--color-hall-brass)';
                  return (
                    <span
                      key={booking.id}
                      style={{ backgroundColor: hallColor }}
                      title={`${hall ? getLocalizedField(hall.name, hall.name_ar, lang) : ''} — ${booking.client_name}`}
                      className="px-1 py-0.5 rounded-sm text-white flex items-center gap-1 min-w-0 text-[11px] font-semibold leading-tight"
                    >
                      {getSlotIcon(booking.time_slot)}
                      <span className="truncate hidden sm:inline">
                        {getShortName(booking.client_name)}
                      </span>
                    </span>
                  );
                })}
                {dayBookings.length > 3 && (
                  <span className="text-[10px] font-mono font-semibold text-text-muted px-1">
                    +{dayBookings.length - 3}
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
