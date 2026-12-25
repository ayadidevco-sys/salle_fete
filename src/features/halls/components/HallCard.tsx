import { Archive, ArrowCounterClockwise, PencilSimple, Users } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import type { AppLang, HallWithDetails } from '@/types/database';
import { Badge, MoneyAmount } from '@/components/ui';
import { getLocalizedField } from '@/utils/i18nHelpers';
import { RATE_TIERS, TIME_SLOTS } from '../halls.schema';

export interface HallCardProps {
  hall: HallWithDetails;
  isAdmin: boolean;
  onEdit: (hall: HallWithDetails) => void;
  onToggleArchive: (hall: HallWithDetails) => void;
}

export function HallCard({ hall, isAdmin, onEdit, onToggleArchive }: HallCardProps) {
  const { t, i18n } = useTranslation(['halls', 'common']);
  const lang: AppLang = i18n.language === 'ar' ? 'ar' : 'fr';

  const rateLookup = new Map<string, number>(
    hall.rate_cards.map((r) => [`${r.tier}_${r.time_slot}`, r.price_millimes])
  );

  const visibleAmenities = hall.amenities.slice(0, 5);
  const extraCount = Math.max(0, hall.amenities.length - 5);

  const primaryName = lang === 'ar' ? hall.name_ar ?? hall.name : hall.name;
  const secondaryName = lang === 'ar' ? hall.name : hall.name_ar;

  return (
    <article className="bg-surface border border-border-default rounded-md overflow-hidden flex flex-col justify-between shadow-[0_1px_2px_rgba(12,10,9,0.04)]">
      <div>
        {/* 4px Hall Color Accent Strip */}
        <div
          className="h-1 w-full"
          style={{ backgroundColor: hall.color_hex }}
          aria-hidden="true"
        />

        <div className="p-lg flex flex-col gap-md">
          {/* Card Header */}
          <div className="flex items-start justify-between gap-sm">
            <div className="min-w-0">
              <div className="flex items-center gap-sm flex-wrap">
                <h2 className="text-base font-semibold text-text-primary">{primaryName}</h2>
                <Badge variant={hall.is_active ? 'success' : 'neutral'}>
                  {hall.is_active ? t('halls:status.active') : t('halls:status.archived')}
                </Badge>
              </div>
              {secondaryName && secondaryName !== primaryName && (
                <p
                  dir={lang === 'ar' ? 'ltr' : 'rtl'}
                  className="text-sm text-text-muted text-start mt-0.5"
                >
                  {secondaryName}
                </p>
              )}
            </div>

            <div className="flex items-center gap-xs shrink-0">
              <span className="inline-flex items-center gap-xs px-sm py-xs rounded-full bg-canvas border border-border-default font-mono text-xs font-semibold text-text-primary tabular-nums whitespace-nowrap">
                <Users size={14} weight="regular" aria-hidden="true" className="text-accent-gold" />
                <span>{t('halls:card.guests', { count: hall.capacity })}</span>
              </span>

              {isAdmin && (
                <>
                  <button
                    type="button"
                    onClick={() => onEdit(hall)}
                    aria-label={t('halls:actions.edit')}
                    title={t('halls:actions.edit')}
                    className="inline-flex items-center justify-center w-9 h-9 rounded-sm border border-border-default bg-surface text-text-secondary hover:bg-muted hover:text-text-primary cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold"
                  >
                    <PencilSimple size={16} weight="regular" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleArchive(hall)}
                    aria-label={
                      hall.is_active ? t('halls:actions.archive') : t('halls:actions.restore')
                    }
                    title={
                      hall.is_active ? t('halls:actions.archive') : t('halls:actions.restore')
                    }
                    className="inline-flex items-center justify-center w-9 h-9 rounded-sm border border-border-default bg-surface text-text-secondary hover:bg-muted hover:text-text-primary cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold"
                  >
                    {hall.is_active ? (
                      <Archive size={16} weight="regular" aria-hidden="true" />
                    ) : (
                      <ArrowCounterClockwise size={16} weight="regular" aria-hidden="true" />
                    )}
                  </button>
                </>
              )}
            </div>
          </div>

          {/* 4x3 Rate Matrix Table */}
          <div className="border border-border-subtle rounded-sm overflow-x-auto">
            <table className="w-full text-start border-collapse">
              <thead>
                <tr className="bg-muted border-b border-border-default text-xs font-semibold uppercase tracking-wider text-text-muted">
                  <th className="py-xs px-sm text-start whitespace-nowrap">
                    {t('halls:card.rateHeader')}
                  </th>
                  {TIME_SLOTS.map((slot) => (
                    <th key={slot} className="py-xs px-sm text-end whitespace-nowrap">
                      {t(`common:timeSlots.${slot}`)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {RATE_TIERS.map((tier) => (
                  <tr key={tier}>
                    <td className="py-xs px-sm text-xs font-semibold text-text-secondary whitespace-nowrap">
                      {t(`common:rateTiers.${tier}`)}
                    </td>
                    {TIME_SLOTS.map((slot) => (
                      <td key={slot} className="py-xs px-sm text-end whitespace-nowrap">
                        <MoneyAmount
                          millimes={rateLookup.get(`${tier}_${slot}`) ?? 0}
                          compact
                          className="text-xs font-semibold text-text-primary"
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Compact Amenities Chips (max 5 + "+N") */}
          {hall.amenities.length > 0 && (
            <div className="flex flex-wrap items-center gap-xs">
              {visibleAmenities.map((a) => (
                <span
                  key={a.id}
                  className="px-sm py-xs rounded-sm bg-muted text-text-secondary border border-border-subtle text-xs font-medium whitespace-nowrap"
                >
                  {getLocalizedField(a.name, a.name_ar, lang)}
                </span>
              ))}
              {extraCount > 0 && (
                <span className="px-sm py-xs rounded-sm bg-accent-gold-soft text-accent-gold border border-accent-gold-border text-xs font-semibold whitespace-nowrap">
                  {t('halls:card.moreAmenities', { count: extraCount })}
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
