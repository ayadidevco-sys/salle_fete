import { DownloadSimple, MagnifyingGlass, Plus } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import type { AppLang, EventType, Hall } from '@/types/database';
import { Button, Select } from '@/components/ui';
import { getLocalizedField } from '@/utils/i18nHelpers';

export type BookingTabKey = 'all' | 'confirmed' | 'pending' | 'unpaid' | 'cancelled';

export interface BookingFiltersProps {
  activeTab: BookingTabKey;
  onTabChange: (tab: BookingTabKey) => void;
  counts: Record<BookingTabKey, number>;
  search: string;
  onSearchChange: (val: string) => void;
  hallFilter: string;
  onHallFilterChange: (val: string) => void;
  eventFilter: string;
  onEventFilterChange: (val: string) => void;
  monthFilter: string;
  onMonthFilterChange: (val: string) => void;
  availableMonths: string[];
  halls: Hall[];
  canCreate: boolean;
  onExportCsv: () => void;
  onCreateNew: () => void;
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

export function BookingFilters({
  activeTab,
  onTabChange,
  counts,
  search,
  onSearchChange,
  hallFilter,
  onHallFilterChange,
  eventFilter,
  onEventFilterChange,
  monthFilter,
  onMonthFilterChange,
  availableMonths,
  halls,
  canCreate,
  onExportCsv,
  onCreateNew,
}: BookingFiltersProps) {
  const { t, i18n } = useTranslation(['bookings', 'common']);
  const lang: AppLang = i18n.language === 'ar' ? 'ar' : 'fr';

  const tabs: Array<{ key: BookingTabKey; label: string }> = [
    { key: 'all', label: t('bookings:tabs.all') },
    { key: 'confirmed', label: t('bookings:tabs.confirmed') },
    { key: 'pending', label: t('bookings:tabs.pending') },
    { key: 'unpaid', label: t('bookings:tabs.unpaid') },
    { key: 'cancelled', label: t('bookings:tabs.cancelled') },
  ];

  return (
    <section className="flex flex-col gap-md">
      {/* Status Tabs + Primary Actions */}
      <div className="flex flex-wrap items-center justify-between gap-md">
        <div role="tablist" className="flex flex-wrap items-center gap-xs">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onTabChange(tab.key)}
                className={[
                  'px-md py-xs min-h-9 rounded-full border text-xs font-semibold whitespace-nowrap cursor-pointer',
                  'transition-colors duration-150 ease-out motion-reduce:transition-none',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold',
                  isActive
                    ? 'bg-primary text-on-primary border-primary'
                    : 'bg-surface text-text-secondary border-border-default hover:bg-muted hover:text-text-primary',
                ].join(' ')}
              >
                {tab.label} (<span className="font-mono tabular-nums">{counts[tab.key]}</span>)
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-sm">
          <Button
            variant="secondary"
            size="md"
            startIcon={<DownloadSimple size={16} weight="regular" aria-hidden="true" />}
            onClick={onExportCsv}
          >
            {t('common:actions.exportCsv')}
          </Button>
          {canCreate && (
            <Button
              variant="primary"
              size="md"
              startIcon={<Plus size={16} weight="regular" aria-hidden="true" />}
              onClick={onCreateNew}
            >
              {t('bookings:newContract')}
            </Button>
          )}
        </div>
      </div>

      {/* Filter Row */}
      <div className="bg-surface border border-border-default rounded-md p-md shadow-[0_1px_2px_rgba(12,10,9,0.04)] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-sm">
        <label className="relative flex items-center w-full">
          <span className="sr-only">{t('common:actions.search')}</span>
          <span
            aria-hidden="true"
            className="absolute start-3 text-text-muted pointer-events-none flex items-center"
          >
            <MagnifyingGlass size={16} weight="regular" />
          </span>
          <input
            type="search"
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={t('bookings:filters.searchPlaceholder')}
            className="w-full min-h-10 ps-9 pe-3 py-2 rounded-sm border border-border-default bg-canvas text-text-primary text-sm placeholder:text-text-muted focus:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold focus:border-accent-gold"
          />
        </label>

        <Select
          aria-label={t('bookings:filters.allHalls')}
          value={hallFilter}
          onChange={(e) => onHallFilterChange(e.target.value)}
          options={[
            { value: 'all', label: t('bookings:filters.allHalls') },
            ...halls.map((h) => ({
              value: h.id,
              label: getLocalizedField(h.name, h.name_ar, lang),
            })),
          ]}
        />

        <Select
          aria-label={t('bookings:filters.allEvents')}
          value={eventFilter}
          onChange={(e) => onEventFilterChange(e.target.value)}
          options={[
            { value: 'all', label: t('bookings:filters.allEvents') },
            ...EVENT_TYPES.map((et) => ({
              value: et,
              label: t(`common:eventTypes.${et}`),
            })),
          ]}
        />

        <Select
          aria-label={t('bookings:filters.allMonths')}
          value={monthFilter}
          onChange={(e) => onMonthFilterChange(e.target.value)}
          options={[
            { value: 'all', label: t('bookings:filters.allMonths') },
            ...availableMonths.map((ym) => ({ value: ym, label: ym })),
          ]}
        />
      </div>
    </section>
  );
}
