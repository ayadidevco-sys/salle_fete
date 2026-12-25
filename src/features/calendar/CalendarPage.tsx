import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { CalendarCheck, CaretLeft, CaretRight, Moon, Sun } from '@phosphor-icons/react';
import type { AppLang } from '@/types/database';
import { useCalendarData, type CalendarBooking } from './useCalendarData';
import { MonthGrid } from './MonthGrid';
import { HallTimelineView } from './HallTimelineView';
import { DayAvailabilityPanel } from './DayAvailabilityPanel';
import { EmptyState, Skeleton } from '@/components/ui';
import { formatMonthYear, getLocalizedField } from '@/utils/i18nHelpers';

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function CalendarPage() {
  const { t, i18n } = useTranslation('calendar');
  const lang: AppLang = i18n.language === 'ar' ? 'ar' : 'fr';
  const [searchParams, setSearchParams] = useSearchParams();

  const todayIso = useMemo(() => getTodayIso(), []);
  const viewMode: 'month' | 'timeline' =
    searchParams.get('view') === 'timeline' ? 'timeline' : 'month';

  const monthParam = searchParams.get('month');
  const parsedMonth = monthParam ? /^(\d{4})-(\d{2})$/.exec(monthParam) : null;
  const currentYear = parsedMonth ? Number(parsedMonth[1]) : Number(todayIso.slice(0, 4));
  const currentMonth = parsedMonth
    ? Math.min(12, Math.max(1, Number(parsedMonth[2])))
    : Number(todayIso.slice(5, 7));

  const dateParam = searchParams.get('date');
  const selectedDate =
    dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam) ? dateParam : todayIso;
  const [hiddenHallIds, setHiddenHallIds] = useState<Set<string>>(new Set());

  const { data, isLoading, isError } = useCalendarData(currentYear, currentMonth);

  const halls = data?.halls ?? [];
  const seasons = data?.seasons ?? [];
  const holidays = data?.holidays ?? [];
  const bookings = data?.bookings ?? [];

  const visibleHallIds = useMemo(() => {
    const set = new Set<string>();
    for (const h of halls) {
      if (!hiddenHallIds.has(h.id)) set.add(h.id);
    }
    return set;
  }, [halls, hiddenHallIds]);

  const bookingsByDate = useMemo(() => {
    const map = new Map<string, CalendarBooking[]>();
    for (const b of bookings) {
      const arr = map.get(b.event_date) ?? [];
      arr.push(b);
      map.set(b.event_date, arr);
    }
    return map;
  }, [bookings]);

  const updateParams = (patch: Record<string, string>) => {
    const next = new URLSearchParams(searchParams);
    for (const [k, v] of Object.entries(patch)) {
      next.set(k, v);
    }
    setSearchParams(next, { replace: true });
  };

  const shiftMonth = (delta: number) => {
    const dt = new Date(Date.UTC(currentYear, currentMonth - 1 + delta, 1));
    const y = dt.getUTCFullYear();
    const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
    updateParams({ month: `${y}-${m}` });
  };

  const handleToday = () => {
    updateParams({ month: todayIso.slice(0, 7), date: todayIso });
  };

  const toggleHall = (hallId: string) => {
    setHiddenHallIds((prev) => {
      const next = new Set(prev);
      if (next.has(hallId)) next.delete(hallId);
      else next.add(hallId);
      return next;
    });
  };

  return (
    <div className="flex flex-col gap-md">
      {/* Calendar Control Bar */}
      <section
        aria-label={t('controlsAria')}
        className="bg-surface border border-border-default rounded-md p-md shadow-[0_1px_2px_rgba(12,10,9,0.04)] flex flex-col gap-md"
      >
        <div className="flex flex-wrap items-center justify-between gap-md">
          {/* View Mode Segmented Control & Month Pager */}
          <div className="flex flex-wrap items-center gap-md">
            <div
              role="group"
              aria-label={t('viewModeAria')}
              className="inline-flex items-center p-xs rounded-sm bg-muted border border-border-default"
            >
              <button
                type="button"
                aria-pressed={viewMode === 'month'}
                onClick={() => updateParams({ view: 'month' })}
                className={[
                  'px-md py-xs rounded-sm text-xs font-semibold whitespace-nowrap cursor-pointer',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold',
                  viewMode === 'month'
                    ? 'bg-surface text-text-primary shadow-[0_1px_2px_rgba(12,10,9,0.04)]'
                    : 'text-text-secondary hover:text-text-primary',
                ].join(' ')}
              >
                {t('views.month')}
              </button>
              <button
                type="button"
                aria-pressed={viewMode === 'timeline'}
                onClick={() => updateParams({ view: 'timeline' })}
                className={[
                  'px-md py-xs rounded-sm text-xs font-semibold whitespace-nowrap cursor-pointer',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold',
                  viewMode === 'timeline'
                    ? 'bg-surface text-text-primary shadow-[0_1px_2px_rgba(12,10,9,0.04)]'
                    : 'text-text-secondary hover:text-text-primary',
                ].join(' ')}
              >
                {t('views.timeline')}
              </button>
            </div>

            <div className="flex items-center gap-xs">
              <button
                type="button"
                onClick={() => shiftMonth(-1)}
                aria-label={t('prevMonth')}
                className="inline-flex items-center justify-center w-10 h-10 rounded-sm bg-surface text-text-secondary border border-border-default hover:bg-muted hover:text-text-primary cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold"
              >
                <CaretLeft size={16} weight="regular" aria-hidden="true" className="rtl:scale-x-[-1]" />
              </button>
              <span className="text-base font-semibold text-text-primary px-sm whitespace-nowrap min-w-[140px] text-center">
                {formatMonthYear(currentYear, currentMonth, lang)}
              </span>
              <button
                type="button"
                onClick={() => shiftMonth(1)}
                aria-label={t('nextMonth')}
                className="inline-flex items-center justify-center w-10 h-10 rounded-sm bg-surface text-text-secondary border border-border-default hover:bg-muted hover:text-text-primary cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold"
              >
                <CaretRight size={16} weight="regular" aria-hidden="true" className="rtl:scale-x-[-1]" />
              </button>
              <button
                type="button"
                onClick={handleToday}
                className="ms-xs px-md py-xs min-h-10 rounded-sm bg-surface text-text-primary border border-border-default hover:bg-muted text-xs font-semibold whitespace-nowrap cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold"
              >
                {t('today')}
              </button>
            </div>
          </div>

          {/* Toggleable Hall Filter Pills */}
          <div className="flex flex-wrap items-center gap-xs" role="group" aria-label={t('filterHallsAria')}>
            {halls.map((hall) => {
              const isVisible = visibleHallIds.has(hall.id);
              return (
                <button
                  key={hall.id}
                  type="button"
                  aria-pressed={isVisible}
                  onClick={() => toggleHall(hall.id)}
                  className={[
                    'inline-flex items-center gap-xs px-sm py-xs min-h-9 rounded-full border text-xs font-semibold whitespace-nowrap cursor-pointer',
                    'transition-colors duration-150 ease-out motion-reduce:transition-none',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold',
                    isVisible
                      ? 'bg-surface text-text-primary border-border-default hover:bg-muted'
                      : 'bg-muted text-text-muted border-border-subtle opacity-60',
                  ].join(' ')}
                >
                  <span
                    aria-hidden="true"
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: hall.color_hex }}
                  />
                  <span>{getLocalizedField(hall.name, hall.name_ar, lang)}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Subtle Icon Legend */}
        <div className="pt-sm border-t border-border-subtle flex flex-wrap items-center gap-lg text-text-muted text-xs font-semibold">
          <span className="inline-flex items-center gap-xs whitespace-nowrap">
            <Sun size={16} weight="regular" aria-hidden="true" />
            <span>{t('legend.day')}</span>
          </span>
          <span className="inline-flex items-center gap-xs whitespace-nowrap">
            <Moon size={16} weight="regular" aria-hidden="true" />
            <span>{t('legend.night')}</span>
          </span>
          <span className="inline-flex items-center gap-xs whitespace-nowrap">
            <CalendarCheck size={16} weight="regular" aria-hidden="true" />
            <span>{t('legend.fullDay')}</span>
          </span>
          <span className="inline-flex items-center gap-xs whitespace-nowrap">
            <span className="w-4 h-0.5 bg-accent-navy inline-block" aria-hidden="true" />
            <span>{t('legend.highSeason')}</span>
          </span>
          <span className="inline-flex items-center gap-xs whitespace-nowrap">
            <span className="w-2 h-2 rounded-full bg-accent-navy inline-block" aria-hidden="true" />
            <span>{t('legend.holiday')}</span>
          </span>
        </div>
      </section>

      {isError && (
        <div className="bg-surface border border-danger-border rounded-md p-md">
          <EmptyState title={t('loadError')} />
        </div>
      )}

      {isLoading ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-lg">
          <Skeleton className="lg:col-span-8 h-[520px] rounded-md" />
          <Skeleton className="lg:col-span-4 h-[520px] rounded-md" />
        </div>
      ) : (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-lg items-start">
          <div className="lg:col-span-8 min-w-0">
            {viewMode === 'month' ? (
              <MonthGrid
                year={currentYear}
                month1Based={currentMonth}
                todayIso={todayIso}
                selectedDate={selectedDate}
                onSelectDate={(iso) => updateParams({ date: iso })}
                halls={halls}
                visibleHallIds={visibleHallIds}
                seasons={seasons}
                holidays={holidays}
                bookingsByDate={bookingsByDate}
              />
            ) : (
              <HallTimelineView
                year={currentYear}
                month1Based={currentMonth}
                selectedDate={selectedDate}
                onSelectDate={(iso) => updateParams({ date: iso })}
                halls={halls}
                visibleHallIds={visibleHallIds}
                holidays={holidays}
                bookingsByDate={bookingsByDate}
              />
            )}
          </div>

          <div className="lg:col-span-4 min-w-0">
            <DayAvailabilityPanel
              selectedDate={selectedDate}
              halls={halls}
              holidays={holidays}
              dayBookings={bookingsByDate.get(selectedDate) ?? []}
            />
          </div>
        </section>
      )}
    </div>
  );
}
