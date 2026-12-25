import { useState } from 'react';
import {
  Buildings,
  CalendarStar,
  CheckCircle,
  ShieldCheck,
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import { VenueIdentityTab } from './components/VenueIdentityTab';
import { SeasonsHolidaysTab } from './components/SeasonsHolidaysTab';
import { StaffRolesTab } from './components/StaffRolesTab';

type SettingsTab = 'venue' | 'seasonsHolidays' | 'team';

export function SettingsPage() {
  const { t } = useTranslation('settings');
  const [searchParams, setSearchParams] = useSearchParams();
  const [showSavedBadge, setShowSavedBadge] = useState(false);

  const initialTab = searchParams.get('tab');
  const activeTab: SettingsTab =
    initialTab === 'seasonsHolidays' || initialTab === 'team' ? initialTab : 'venue';

  const setTab = (tab: SettingsTab) => {
    const next = new URLSearchParams(searchParams);
    if (tab === 'venue') next.delete('tab');
    else next.set('tab', tab);
    setSearchParams(next, { replace: true });
  };

  const tabs: Array<{ key: SettingsTab; icon: typeof Buildings }> = [
    { key: 'venue', icon: Buildings },
    { key: 'seasonsHolidays', icon: CalendarStar },
    { key: 'team', icon: ShieldCheck },
  ];

  return (
    <div className="flex flex-col gap-lg">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-sm">
        <h1 className="text-[22px] leading-[1.3] font-semibold text-text-primary whitespace-nowrap">
          {t('title')}
        </h1>
        {showSavedBadge && (
          <span
            role="status"
            className="inline-flex items-center gap-xs px-sm py-xs rounded-full bg-success-soft text-success border border-success-border text-xs font-semibold whitespace-nowrap"
          >
            <CheckCircle size={15} weight="fill" aria-hidden="true" />
            <span>{t('savedBadge')}</span>
          </span>
        )}
      </div>

      {/* Horizontal Tabs */}
      <nav
        aria-label={t('title')}
        role="tablist"
        className="flex flex-wrap items-center gap-xs border-b border-border-default pb-md"
      >
        {tabs.map(({ key, icon: Icon }) => {
          const active = activeTab === key;
          return (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(key)}
              className={[
                'inline-flex items-center gap-xs px-md py-xs min-h-10 rounded-full text-xs font-semibold whitespace-nowrap cursor-pointer',
                'transition-colors duration-150 ease-out motion-reduce:transition-none',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold',
                active
                  ? 'bg-primary text-on-primary'
                  : 'bg-surface text-text-secondary border border-border-default hover:text-text-primary',
              ].join(' ')}
            >
              <Icon size={16} weight="regular" aria-hidden="true" />
              <span>{t(`tabs.${key}`)}</span>
            </button>
          );
        })}
      </nav>

      {/* Active Tab Panel */}
      {activeTab === 'venue' && (
        <VenueIdentityTab
          onSavedBadge={() => {
            setShowSavedBadge(true);
            window.setTimeout(() => setShowSavedBadge(false), 3000);
          }}
        />
      )}
      {activeTab === 'seasonsHolidays' && <SeasonsHolidaysTab />}
      {activeTab === 'team' && <StaffRolesTab />}
    </div>
  );
}
