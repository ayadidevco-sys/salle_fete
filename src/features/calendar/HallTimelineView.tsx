import { CalendarCheck, Moon, Sun } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import type { AppLang, Hall, Holiday } from '@/types/database';
import type { CalendarBooking } from './useCalendarData';
import { getLocalizedField } from '@/utils/i18nHelpers';

export interface HallTimelineViewProps {
  year: number;
  month1Based: number;
  selectedDate: string;
  onSelectDate: (isoDate: string) => void;
  halls: Hall[];
  visibleHallIds: Set<string>;
  holidays: Holiday[];
  bookingsByDate: Map<string, CalendarBooking[]>;
}

/**
 * Horizontal multi-hall timeline matrix displaying every day of the month per hall,
 * explicitly splitting DAY / NIGHT / FULL_DAY indicators using each hall's color_hex.
 */
export function HallTimelineView({
  year,
  month1Based,
  selectedDate,
  onSelectDate,
  halls,
  visibleHallIds,
  holidays,
  bookingsByDate,
}: HallTimelineViewProps) {
  const { t, i18n } = useTranslation('calendar');
  const lang: AppLang = i18n.language === 'ar' ? 'ar' : 'fr';
  const daysInMonth = new Date(Date.UTC(year, month1Based, 0)).getUTCDate();
  const days = Array.from({ length: daysInMonth }, (_, i) => i + 1);
  const visibleHalls = halls.filter((h) => visibleHallIds.has(h.id));

  return (
    <div className="bg-surface border border-border-default rounded-md shadow-[0_1px_2px_rgba(12,10,9,0.04)] overflow-x-auto">
      <table className="w-full border-collapse text-xs">
        <thead>
          <tr className="bg-muted border-b border-border-default">
            <th className="sticky start-0 z-10 bg-muted px-md py-sm text-start font-semibold text-text-muted min-w-[190px] border-e border-border-subtle">
              {t('timeline.hallColumn')}
            </th>
            {days.map((day) => {
              const iso = `${year}-${String(month1Based).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
              const md = `${String(month1Based).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
              const isHoliday = holidays.some((h) =>
                h.is_recurring ? h.month_day === md : h.holiday_date === iso
              );
              const isSelected = iso === selectedDate;
              return (
                <th
                  key={iso}
                  className={[
                    'px-1 py-sm text-center min-w-[44px] border-e border-border-subtle',
                    isSelected ? 'bg-accent-gold-soft text-accent-gold' : 'text-text-muted',
                  ].join(' ')}
                >
                  <button
                    type="button"
                    onClick={() => onSelectDate(iso)}
                    className="flex flex-col items-center gap-0.5 w-full cursor-pointer font-mono tabular-nums"
                  >
                    <span>{day}</span>
                    {isHoliday && <span className="w-1.5 h-1.5 rounded-full bg-accent-navy" aria-hidden="true" />}
                  </button>
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {visibleHalls.map((hall) => (
            <tr key={hall.id} className="border-b border-border-subtle last:border-b-0">
              <td className="sticky start-0 z-10 bg-surface px-md py-sm border-e border-border-subtle">
                <div className="flex items-center gap-sm min-w-0">
                  <span
                    aria-hidden="true"
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: hall.color_hex }}
                  />
                  <span className="font-semibold text-text-primary truncate">
                    {getLocalizedField(hall.name, hall.name_ar, lang)}
                  </span>
                </div>
              </td>
              {days.map((day) => {
                const iso = `${year}-${String(month1Based).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                const isSelected = iso === selectedDate;
                const cellBookings = (bookingsByDate.get(iso) ?? []).filter(
                  (b) => b.hall_id === hall.id
                );
                const fullDay = cellBookings.find((b) => b.time_slot === 'FULL_DAY');
                const daySlot = cellBookings.find((b) => b.time_slot === 'DAY');
                const nightSlot = cellBookings.find((b) => b.time_slot === 'NIGHT');

                return (
                  <td
                    key={iso}
                    className={[
                      'p-1 border-e border-border-subtle text-center align-middle',
                      isSelected ? 'bg-accent-gold-soft/60' : '',
                    ].join(' ')}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectDate(iso)}
                      aria-label={`${getLocalizedField(hall.name, hall.name_ar, lang)} ${iso}`}
                      className="w-full min-h-[36px] flex flex-col items-center justify-center gap-0.5 rounded-sm cursor-pointer hover:bg-muted/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold"
                    >
                      {fullDay ? (
                        <span
                          style={{ backgroundColor: hall.color_hex }}
                          title={fullDay.client_name}
                          className="w-full h-7 rounded-sm text-white flex items-center justify-center"
                        >
                          <CalendarCheck size={14} weight="regular" aria-hidden="true" />
                        </span>
                      ) : (
                        <>
                          {daySlot && (
                            <span
                              style={{ backgroundColor: hall.color_hex }}
                              title={`DAY — ${daySlot.client_name}`}
                              className="w-full h-3.5 rounded-sm text-white flex items-center justify-center"
                            >
                              <Sun size={10} weight="regular" aria-hidden="true" />
                            </span>
                          )}
                          {nightSlot && (
                            <span
                              style={{ backgroundColor: hall.color_hex }}
                              title={`NIGHT — ${nightSlot.client_name}`}
                              className="w-full h-3.5 rounded-sm text-white flex items-center justify-center opacity-90"
                            >
                              <Moon size={10} weight="regular" aria-hidden="true" />
                            </span>
                          )}
                        </>
                      )}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
