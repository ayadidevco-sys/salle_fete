import { PencilSimple, Plus } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import type { AppLang } from '@/types/database';
import { Badge, BiDiText, Button, EmptyState, MoneyAmount } from '@/components/ui';
import { formatDateLocalized, getLocalizedField } from '@/utils/i18nHelpers';
import type { EnrichedClient } from '../useClients';
import { getClientInitials } from './ClientsTable';

export interface ClientProfilePanelProps {
  client: EnrichedClient | null;
  canEdit: boolean;
  onEdit: (client: EnrichedClient) => void;
}

export function ClientProfilePanel({ client, canEdit, onEdit }: ClientProfilePanelProps) {
  const { t, i18n } = useTranslation(['clients', 'common']);
  const lang: AppLang = i18n.language === 'ar' ? 'ar' : 'fr';

  if (!client) {
    return (
      <aside className="bg-surface border border-border-default rounded-md p-lg shadow-[0_1px_2px_rgba(12,10,9,0.04)]">
        <EmptyState
          title={t('clients:profile.selectPromptTitle')}
          description={t('clients:profile.selectPromptDesc')}
        />
      </aside>
    );
  }

  const tagVariant =
    client.eventsCount >= 3 ? 'gold' : client.eventsCount === 2 ? 'navy' : 'neutral';
  const tagLabel =
    client.eventsCount >= 3
      ? t('clients:profile.tagLoyal')
      : client.eventsCount === 2
        ? t('clients:profile.tagRegular')
        : t('clients:profile.tagNew');

  return (
    <aside className="bg-surface border border-border-default rounded-md p-lg shadow-[0_1px_2px_rgba(12,10,9,0.04)] flex flex-col gap-md">
      {/* Profile Header */}
      <div className="flex items-start justify-between gap-sm pb-md border-b border-border-subtle">
        <div className="flex items-center gap-sm min-w-0">
          <div
            className="w-11 h-11 rounded-full bg-primary text-on-primary flex items-center justify-center shrink-0 text-sm font-semibold"
            aria-hidden="true"
          >
            {getClientInitials(client.full_name)}
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-text-primary truncate">
              {client.full_name}
            </h2>
            <div className="mt-1">
              <Badge variant={tagVariant}>{tagLabel}</Badge>
            </div>
          </div>
        </div>
        {canEdit && (
          <Button
            variant="secondary"
            size="sm"
            startIcon={<PencilSimple size={15} weight="regular" aria-hidden="true" />}
            onClick={() => onEdit(client)}
          >
            {t('clients:actions.edit')}
          </Button>
        )}
      </div>

      {/* 3 Mini KPI Tiles */}
      <div className="grid grid-cols-3 gap-xs">
        <div className="px-xs py-sm rounded-sm bg-canvas border border-border-subtle text-center">
          <span className="block text-xs font-semibold text-text-muted">
            {t('clients:profile.kpiContracts')}
          </span>
          <span className="font-mono text-xs font-bold text-text-primary tabular-nums inline-block mt-0.5">
            {client.eventsCount}
          </span>
        </div>
        <div className="px-xs py-sm rounded-sm bg-canvas border border-border-subtle text-center">
          <span className="block text-xs font-semibold text-text-muted">
            {t('clients:profile.kpiBilled')}
          </span>
          <div className="mt-0.5">
            <MoneyAmount
              millimes={client.totalBilledMillimes}
              compact
              className="text-xs font-bold text-text-primary"
            />
          </div>
        </div>
        <div className="px-xs py-sm rounded-sm bg-canvas border border-border-subtle text-center">
          <span className="block text-xs font-semibold text-text-muted">
            {t('clients:profile.kpiDue')}
          </span>
          <div className="mt-0.5">
            <MoneyAmount
              millimes={client.balanceDueMillimes}
              compact
              className={
                client.balanceDueMillimes > 0
                  ? 'text-xs font-bold text-warning'
                  : 'text-xs font-bold text-success'
              }
            />
          </div>
        </div>
      </div>

      {/* Structured Contact Details */}
      <div className="flex flex-col gap-sm pb-md border-b border-border-subtle text-xs">
        <div className="flex items-center justify-between gap-sm">
          <span className="font-semibold text-text-muted">{t('clients:profile.cin')}</span>
          {client.cin ? (
            <BiDiText className="font-semibold text-text-primary">{client.cin}</BiDiText>
          ) : (
            <span className="text-text-muted">—</span>
          )}
        </div>
        <div className="flex items-center justify-between gap-sm">
          <span className="font-semibold text-text-muted">
            {t('clients:profile.phonePrimary')}
          </span>
          <BiDiText className="font-semibold text-text-primary">{client.phone}</BiDiText>
        </div>
        {client.secondary_phone && (
          <div className="flex items-center justify-between gap-sm">
            <span className="font-semibold text-text-muted">
              {t('clients:profile.phoneSecondary')}
            </span>
            <BiDiText className="text-text-secondary">{client.secondary_phone}</BiDiText>
          </div>
        )}
        {client.email && (
          <div className="flex items-center justify-between gap-sm">
            <span className="font-semibold text-text-muted">{t('clients:profile.email')}</span>
            <BiDiText className="text-text-secondary truncate max-w-[65%]">{client.email}</BiDiText>
          </div>
        )}
        {client.address && (
          <div className="flex flex-col gap-xs pt-xs">
            <span className="font-semibold text-text-muted">{t('clients:profile.address')}</span>
            <p className="text-text-secondary">{client.address}</p>
          </div>
        )}
        {client.notes && (
          <div className="flex flex-col gap-xs p-sm rounded-sm bg-canvas border border-border-subtle">
            <span className="font-semibold text-text-muted">{t('clients:profile.notes')}</span>
            <p className="text-text-secondary whitespace-pre-line">{client.notes}</p>
          </div>
        )}
      </div>

      {/* Chronological Booking History */}
      <div className="flex flex-col gap-sm">
        <span className="text-xs font-semibold text-text-primary">
          {t('clients:profile.historyTitle')}
        </span>
        {client.bookings.length === 0 ? (
          <p className="text-xs text-text-muted">{t('clients:profile.noHistory')}</p>
        ) : (
          <div className="flex flex-col gap-xs">
            {client.bookings.map((b) => {
              const isSettled = b.status !== 'CANCELLED' && b.balance_due_millimes <= 0;
              const badgeVariant =
                b.status === 'CANCELLED'
                  ? 'danger'
                  : b.status === 'PENDING' || b.status === 'DRAFT'
                    ? 'warning'
                    : 'success';
              const badgeText = isSettled
                ? t('clients:profile.settled')
                : t(`common:bookingStatuses.${b.status}`);

              return (
                <Link
                  key={b.id}
                  to={`/bookings?contract=${b.id}`}
                  className="block p-sm rounded-sm bg-canvas border border-border-subtle hover:border-accent-gold transition-colors duration-150 ease-out motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold"
                >
                  <div className="flex items-center justify-between gap-sm mb-xs">
                    <BiDiText className="text-xs font-semibold text-text-primary">
                      {b.reference_code}
                    </BiDiText>
                    <Badge variant={badgeVariant}>{badgeText}</Badge>
                  </div>
                  <div className="flex items-center justify-between gap-sm text-xs">
                    <span className="inline-flex items-center gap-xs text-text-secondary min-w-0">
                      <span
                        aria-hidden="true"
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: b.hall?.color_hex ?? 'var(--color-hall-brass)' }}
                      />
                      <span className="truncate">
                        {b.hall
                          ? getLocalizedField(b.hall.name, b.hall.name_ar, lang)
                          : '—'}{' '}
                        · {formatDateLocalized(b.event_date, lang, { short: true })}
                      </span>
                    </span>
                    <MoneyAmount
                      millimes={b.total_price_millimes}
                      compact
                      className="text-xs font-semibold text-text-primary shrink-0"
                    />
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>

      {/* Full-Width CTA */}
      {canEdit && (
        <Link
          to={`/bookings?action=new&client=${client.id}`}
          className="w-full inline-flex items-center justify-center gap-xs px-md py-sm min-h-10 rounded-sm bg-accent-gold text-on-accent-gold hover:bg-accent-gold-hover text-xs font-semibold whitespace-nowrap transition-colors duration-150 ease-out motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold focus-visible:ring-offset-2"
        >
          <Plus size={16} weight="regular" aria-hidden="true" />
          <span className="truncate">{t('clients:actions.newBookingForClient')}</span>
        </Link>
      )}
    </aside>
  );
}
