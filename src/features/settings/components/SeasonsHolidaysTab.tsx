import { useState } from 'react';
import {
  ArrowCounterClockwise,
  CalendarCheck,
  PencilSimple,
  Plus,
  Sun,
  Trash,
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import type { AppLang, CalendarType, Holiday, Season } from '@/types/database';
import { Badge, BiDiText, Button, Input, useToast } from '@/components/ui';
import { getLocalizedField } from '@/utils/i18nHelpers';
import {
  useDeleteHoliday,
  useDeleteSeason,
  useHolidaysQuery,
  useSaveHoliday,
  useSaveSeason,
  useSeasonsQuery,
  useSeedOfficialTnHolidays,
} from '../useSettings';

export function SeasonsHolidaysTab() {
  const { t, i18n } = useTranslation(['settings', 'common']);
  const lang: AppLang = i18n.language === 'ar' ? 'ar' : 'fr';
  const { showToast } = useToast();

  const seasonsQuery = useSeasonsQuery();
  const holidaysQuery = useHolidaysQuery();
  const saveSeason = useSaveSeason();
  const deleteSeason = useDeleteSeason();
  const saveHoliday = useSaveHoliday();
  const deleteHoliday = useDeleteHoliday();
  const seedDefaults = useSeedOfficialTnHolidays();

  const seasons = seasonsQuery.data ?? [];
  const holidays = holidaysQuery.data ?? [];

  // Season inline form state
  const [editingSeasonId, setEditingSeasonId] = useState<string | null>(null);
  const [sName, setSName] = useState('');
  const [sNameAr, setSNameAr] = useState('');
  const [sStartMonth, setSStartMonth] = useState('6');
  const [sStartDay, setSStartDay] = useState('1');
  const [sEndMonth, setSEndMonth] = useState('8');
  const [sEndDay, setSEndDay] = useState('31');
  const [sActive, setSActive] = useState(true);

  // Holiday inline form state
  const [showHolidayForm, setShowHolidayForm] = useState(false);
  const [editingHolidayId, setEditingHolidayId] = useState<string | null>(null);
  const [hName, setHName] = useState('');
  const [hNameAr, setHNameAr] = useState('');
  const [hDate, setHDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [hCalType, setHCalType] = useState<CalendarType>('GREGORIAN');
  const [hRecurring, setHRecurring] = useState(true);

  const resetSeasonForm = () => {
    setEditingSeasonId(null);
    setSName('');
    setSNameAr('');
    setSStartMonth('6');
    setSStartDay('1');
    setSEndMonth('8');
    setSEndDay('31');
    setSActive(true);
  };

  const editSeason = (s: Season) => {
    setEditingSeasonId(s.id);
    setSName(s.name);
    setSNameAr(s.name_ar ?? '');
    setSStartMonth(String(s.start_month));
    setSStartDay(String(s.start_day));
    setSEndMonth(String(s.end_month));
    setSEndDay(String(s.end_day));
    setSActive(s.is_active);
  };

  const handleSaveSeason = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sName.trim()) return;
    try {
      await saveSeason.mutateAsync({
        editingId: editingSeasonId ?? undefined,
        values: {
          name: sName.trim(),
          name_ar: sNameAr.trim(),
          start_month: Number(sStartMonth),
          start_day: Number(sStartDay),
          end_month: Number(sEndMonth),
          end_day: Number(sEndDay),
          is_active: sActive,
        },
      });
      showToast(t('settings:toasts.seasonSaved'), 'success');
      resetSeasonForm();
    } catch {
      showToast(t('settings:toasts.saveFailed'), 'danger');
    }
  };

  const handleDeleteSeason = async (id: string) => {
    try {
      await deleteSeason.mutateAsync(id);
      showToast(t('settings:toasts.seasonDeleted'), 'success');
    } catch {
      showToast(t('common:errors.generic'), 'danger');
    }
  };

  const resetHolidayForm = () => {
    setEditingHolidayId(null);
    setHName('');
    setHNameAr('');
    setHDate(new Date().toISOString().slice(0, 10));
    setHCalType('GREGORIAN');
    setHRecurring(true);
    setShowHolidayForm(false);
  };

  const editHoliday = (h: Holiday) => {
    setEditingHolidayId(h.id);
    setHName(h.name);
    setHNameAr(h.name_ar ?? '');
    setHCalType(h.calendar_type);
    setHRecurring(h.is_recurring);
    setHDate(
      h.holiday_date ??
        `${new Date().getFullYear()}-${h.month_day ?? '01-01'}`
    );
    setShowHolidayForm(true);
  };

  const handleSaveHoliday = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hName.trim() || !hDate) return;
    try {
      await saveHoliday.mutateAsync({
        editingId: editingHolidayId ?? undefined,
        values: {
          name: hName.trim(),
          name_ar: hNameAr.trim(),
          date: hDate,
          calendar_type: hCalType,
          is_recurring: hRecurring,
        },
      });
      showToast(t('settings:toasts.holidaySaved'), 'success');
      resetHolidayForm();
    } catch {
      showToast(t('settings:toasts.saveFailed'), 'danger');
    }
  };

  const handleDeleteHoliday = async (id: string) => {
    try {
      await deleteHoliday.mutateAsync(id);
      showToast(t('settings:toasts.holidayDeleted'), 'success');
    } catch {
      showToast(t('common:errors.generic'), 'danger');
    }
  };

  const handleSeedDefaults = async () => {
    try {
      const count = await seedDefaults.mutateAsync(holidays);
      showToast(t('settings:toasts.defaultsLoaded', { count }), 'success');
    } catch {
      showToast(t('common:errors.generic'), 'danger');
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-lg items-start">
      {/* Left 5 cols: Seasons */}
      <section className="lg:col-span-5 bg-surface border border-border-default rounded-md p-lg shadow-[0_1px_2px_rgba(12,10,9,0.04)] flex flex-col gap-md">
        <div className="flex items-center gap-sm pb-sm border-b border-border-subtle">
          <Sun size={18} weight="regular" aria-hidden="true" className="text-accent-gold" />
          <h2 className="text-base font-semibold text-text-primary">
            {t('settings:seasons.title')}
          </h2>
        </div>

        <div className="flex flex-col gap-sm">
          {seasons.length === 0 ? (
            <p className="text-xs text-text-muted">{t('settings:seasons.empty')}</p>
          ) : (
            seasons.map((s) => (
              <article
                key={s.id}
                className={[
                  'p-md rounded-md border flex items-start justify-between gap-sm',
                  s.is_active ? 'border-border-default bg-canvas' : 'border-border-subtle bg-surface',
                ].join(' ')}
              >
                <div className="min-w-0 flex flex-col gap-xs">
                  <div className="flex items-center gap-sm flex-wrap">
                    <h3 className="text-xs font-semibold text-text-primary">
                      {getLocalizedField(s.name, s.name_ar, lang)}
                    </h3>
                    <Badge variant={s.is_active ? 'navy' : 'neutral'}>
                      {s.is_active ? t('settings:seasons.active') : t('settings:seasons.inactive')}
                    </Badge>
                  </div>
                  <p className="font-mono text-xs text-text-secondary tabular-nums">
                    <BiDiText>
                      {String(s.start_day).padStart(2, '0')}/{String(s.start_month).padStart(2, '0')} →{' '}
                      {String(s.end_day).padStart(2, '0')}/{String(s.end_month).padStart(2, '0')}
                    </BiDiText>
                  </p>
                </div>
                <div className="flex items-center gap-xs shrink-0">
                  <button
                    type="button"
                    aria-label={t('common:actions.edit')}
                    onClick={() => editSeason(s)}
                    className="w-8 h-8 inline-flex items-center justify-center rounded-sm border border-border-default bg-surface text-text-secondary hover:bg-muted cursor-pointer"
                  >
                    <PencilSimple size={14} weight="regular" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label={t('common:actions.delete')}
                    onClick={() => void handleDeleteSeason(s.id)}
                    className="w-8 h-8 inline-flex items-center justify-center rounded-sm border border-border-default bg-surface text-danger hover:bg-danger-soft cursor-pointer"
                  >
                    <Trash size={14} weight="regular" aria-hidden="true" />
                  </button>
                </div>
              </article>
            ))
          )}
        </div>

        {/* Inline Season Form */}
        <form
          onSubmit={(e) => void handleSaveSeason(e)}
          className="p-md rounded-md bg-muted border border-border-subtle flex flex-col gap-sm"
        >
          <p className="text-xs font-semibold text-text-primary">
            {t('settings:seasons.formTitle')}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-sm">
            <Input
              id="season-name-fr"
              label={t('settings:seasons.nameFr')}
              value={sName}
              onChange={(e) => setSName(e.target.value)}
              required
            />
            <Input
              id="season-name-ar"
              label={t('settings:seasons.nameAr')}
              dir="rtl"
              value={sNameAr}
              onChange={(e) => setSNameAr(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-4 gap-xs">
            <Input
              id="season-start-day"
              type="number"
              min={1}
              max={31}
              label={t('settings:seasons.startDay')}
              value={sStartDay}
              onChange={(e) => setSStartDay(e.target.value)}
            />
            <Input
              id="season-start-month"
              type="number"
              min={1}
              max={12}
              label={t('settings:seasons.startMonth')}
              value={sStartMonth}
              onChange={(e) => setSStartMonth(e.target.value)}
            />
            <Input
              id="season-end-day"
              type="number"
              min={1}
              max={31}
              label={t('settings:seasons.endDay')}
              value={sEndDay}
              onChange={(e) => setSEndDay(e.target.value)}
            />
            <Input
              id="season-end-month"
              type="number"
              min={1}
              max={12}
              label={t('settings:seasons.endMonth')}
              value={sEndMonth}
              onChange={(e) => setSEndMonth(e.target.value)}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-sm pt-xs">
            <label className="inline-flex items-center gap-xs cursor-pointer text-xs text-text-secondary">
              <input
                type="checkbox"
                checked={sActive}
                onChange={(e) => setSActive(e.target.checked)}
                className="rounded-sm border-border-default accent-accent-gold"
              />
              <span>{t('settings:seasons.isActive')}</span>
            </label>
            <div className="flex items-center gap-xs">
              {editingSeasonId && (
                <Button variant="secondary" size="sm" type="button" onClick={resetSeasonForm}>
                  {t('common:actions.cancel')}
                </Button>
              )}
              <Button variant="primary" size="sm" type="submit" isLoading={saveSeason.isPending}>
                {editingSeasonId ? t('settings:seasons.update') : t('settings:seasons.add')}
              </Button>
            </div>
          </div>
        </form>
      </section>

      {/* Right 7 cols: Tunisian Holidays */}
      <section className="lg:col-span-7 bg-surface border border-border-default rounded-md p-lg shadow-[0_1px_2px_rgba(12,10,9,0.04)] flex flex-col gap-md">
        <div className="flex flex-wrap items-center justify-between gap-sm pb-sm border-b border-border-subtle">
          <div className="flex items-center gap-sm">
            <CalendarCheck size={18} weight="regular" aria-hidden="true" className="text-accent-gold" />
            <h2 className="text-base font-semibold text-text-primary">
              {t('settings:holidays.title')}
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-xs">
            <Button
              variant="secondary"
              size="sm"
              isLoading={seedDefaults.isPending}
              startIcon={<ArrowCounterClockwise size={14} weight="regular" aria-hidden="true" />}
              onClick={() => void handleSeedDefaults()}
            >
              {t('settings:holidays.loadDefaults')}
            </Button>
            <Button
              variant="primary"
              size="sm"
              startIcon={<Plus size={14} weight="regular" aria-hidden="true" />}
              onClick={() => {
                setEditingHolidayId(null);
                setShowHolidayForm((v) => !v);
              }}
            >
              {t('settings:holidays.addHoliday')}
            </Button>
          </div>
        </div>

        {/* Inline Add/Edit Holiday Panel */}
        {showHolidayForm && (
          <form
            onSubmit={(e) => void handleSaveHoliday(e)}
            className="p-md rounded-md bg-muted border border-border-default flex flex-col gap-sm"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-sm">
              <Input
                id="holiday-name-fr"
                label={`${t('settings:holidays.nameFr')} *`}
                value={hName}
                onChange={(e) => setHName(e.target.value)}
                required
              />
              <Input
                id="holiday-name-ar"
                label={t('settings:holidays.nameAr')}
                dir="rtl"
                value={hNameAr}
                onChange={(e) => setHNameAr(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-sm items-end">
              <div className="sm:col-span-5">
                <Input
                  id="holiday-date"
                  type="date"
                  label={`${t('settings:holidays.date')} *`}
                  dir="ltr"
                  className="font-mono"
                  value={hDate}
                  onChange={(e) => setHDate(e.target.value)}
                  required
                />
              </div>
              <div className="sm:col-span-7 flex flex-col gap-1">
                <span className="text-xs font-semibold text-text-secondary">
                  {t('settings:holidays.calendarType')}
                </span>
                <div className="inline-flex items-center p-xs rounded-sm bg-surface border border-border-default w-fit">
                  <button
                    type="button"
                    onClick={() => setHCalType('GREGORIAN')}
                    className={[
                      'px-sm py-xs rounded-sm text-xs font-semibold cursor-pointer',
                      hCalType === 'GREGORIAN'
                        ? 'bg-muted text-text-primary'
                        : 'text-text-secondary',
                    ].join(' ')}
                  >
                    {t('settings:holidays.gregorian')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setHCalType('HIJRI');
                      setHRecurring(false);
                    }}
                    className={[
                      'px-sm py-xs rounded-sm text-xs font-semibold cursor-pointer',
                      hCalType === 'HIJRI'
                        ? 'bg-muted text-text-primary'
                        : 'text-text-secondary',
                    ].join(' ')}
                  >
                    {t('settings:holidays.hijri')}
                  </button>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-sm pt-xs border-t border-border-subtle">
              <label className="inline-flex items-center gap-xs text-xs text-text-secondary cursor-pointer">
                <input
                  type="checkbox"
                  checked={hCalType === 'GREGORIAN' && hRecurring}
                  disabled={hCalType === 'HIJRI'}
                  onChange={(e) => setHRecurring(e.target.checked)}
                  className="rounded-sm border-border-default accent-accent-gold"
                />
                <span>{t('settings:holidays.recurring')}</span>
              </label>
              <div className="flex items-center gap-xs">
                <Button variant="secondary" size="sm" type="button" onClick={resetHolidayForm}>
                  {t('common:actions.cancel')}
                </Button>
                <Button variant="primary" size="sm" type="submit" isLoading={saveHoliday.isPending}>
                  {t('common:actions.save')}
                </Button>
              </div>
            </div>
          </form>
        )}

        {/* Holidays Table */}
        <div className="border border-border-default rounded-md overflow-x-auto">
          <table className="w-full text-start border-collapse">
            <thead>
              <tr className="bg-muted border-b border-border-default text-xs font-semibold uppercase tracking-wider text-text-muted">
                <th className="py-sm px-md text-start">{t('settings:holidays.colEvent')}</th>
                <th className="py-sm px-sm text-start">{t('settings:holidays.colDate')}</th>
                <th className="py-sm px-sm text-start">{t('settings:holidays.colType')}</th>
                <th className="py-sm px-md text-end">{t('settings:holidays.colActions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {holidays.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-lg px-md text-center text-xs text-text-muted">
                    {t('settings:holidays.empty')}
                  </td>
                </tr>
              ) : (
                holidays.map((h) => (
                  <tr key={h.id} className="hover:bg-canvas">
                    <td className="py-sm px-md">
                      <p className="text-xs font-semibold text-text-primary">{h.name}</p>
                      {h.name_ar && (
                        <p dir="rtl" className="text-xs text-text-muted text-start">
                          {h.name_ar}
                        </p>
                      )}
                    </td>
                    <td className="py-sm px-sm whitespace-nowrap">
                      <BiDiText className="text-xs font-medium text-text-primary">
                        {h.is_recurring ? h.month_day ?? '—' : h.holiday_date ?? '—'}
                      </BiDiText>
                    </td>
                    <td className="py-sm px-sm whitespace-nowrap">
                      <Badge variant={h.calendar_type === 'HIJRI' ? 'warning' : 'success'}>
                        {h.calendar_type === 'HIJRI'
                          ? t('settings:holidays.badgeHijri')
                          : t('settings:holidays.badgeGregRecurring')}
                      </Badge>
                    </td>
                    <td className="py-sm px-md text-end whitespace-nowrap">
                      <div className="inline-flex items-center gap-xs">
                        <button
                          type="button"
                          aria-label={t('common:actions.edit')}
                          onClick={() => editHoliday(h)}
                          className="w-8 h-8 inline-flex items-center justify-center rounded-sm border border-border-default bg-surface text-text-secondary hover:bg-muted cursor-pointer"
                        >
                          <PencilSimple size={14} weight="regular" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          aria-label={t('common:actions.delete')}
                          onClick={() => void handleDeleteHoliday(h.id)}
                          className="w-8 h-8 inline-flex items-center justify-center rounded-sm border border-border-default bg-surface text-danger hover:bg-danger-soft cursor-pointer"
                        >
                          <Trash size={14} weight="regular" aria-hidden="true" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
