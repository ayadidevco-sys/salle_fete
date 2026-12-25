import { useTranslation } from 'react-i18next';
import { BiDiText, EmptyState, MoneyAmount } from '@/components/ui';
import type { EnrichedClient } from '../useClients';

export interface ClientsTableProps {
  clients: EnrichedClient[];
  selectedClientId: string | null;
  onSelect: (clientId: string) => void;
}

export function getClientInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ''}${parts[parts.length - 1]![0] ?? ''}`.toUpperCase();
}

export function ClientsTable({ clients, selectedClientId, onSelect }: ClientsTableProps) {
  const { t } = useTranslation('clients');

  if (clients.length === 0) {
    return (
      <div className="bg-surface border border-border-default rounded-md p-xl shadow-[0_1px_2px_rgba(12,10,9,0.04)]">
        <EmptyState
          title={t('table.emptyTitle')}
          description={t('table.emptyDescription')}
        />
      </div>
    );
  }

  return (
    <section
      aria-label={t('title')}
      className="bg-surface border border-border-default rounded-md overflow-hidden shadow-[0_1px_2px_rgba(12,10,9,0.04)]"
    >
      <div className="overflow-x-auto">
        <table className="w-full text-start border-collapse">
          <thead>
            <tr className="border-b border-border-default bg-muted text-xs font-semibold uppercase tracking-wider text-text-muted">
              <th className="py-sm px-sm text-start whitespace-nowrap">{t('table.client')}</th>
              <th className="py-sm px-sm text-start whitespace-nowrap">{t('table.phones')}</th>
              <th className="py-sm px-sm text-start whitespace-nowrap">{t('table.cin')}</th>
              <th className="py-sm px-xs text-center whitespace-nowrap">{t('table.events')}</th>
              <th className="py-sm px-sm text-end whitespace-nowrap">{t('table.totalBilled')}</th>
              <th className="py-sm px-sm text-end whitespace-nowrap">{t('table.balanceDue')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-subtle">
            {clients.map((c) => {
              const isSelected = c.id === selectedClientId;
              return (
                <tr
                  key={c.id}
                  onClick={() => onSelect(c.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelect(c.id);
                    }
                  }}
                  tabIndex={0}
                  aria-selected={isSelected}
                  className={[
                    'cursor-pointer transition-colors duration-150 ease-out motion-reduce:transition-none',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent-gold',
                    isSelected ? 'bg-accent-gold-soft' : 'hover:bg-canvas',
                  ].join(' ')}
                >
                  <td className="py-sm px-sm">
                    <div className="flex items-center gap-sm min-w-[160px]">
                      <div
                        className={[
                          'w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-xs font-semibold',
                          isSelected
                            ? 'bg-accent-gold text-on-accent-gold'
                            : 'bg-muted text-text-primary border border-border-default',
                        ].join(' ')}
                        aria-hidden="true"
                      >
                        {getClientInitials(c.full_name)}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-text-primary truncate">
                          {c.full_name}
                        </p>
                        {c.email && (
                          <p className="text-xs text-text-muted truncate max-w-[160px]">
                            {c.email}
                          </p>
                        )}
                      </div>
                    </div>
                  </td>

                  <td className="py-sm px-sm whitespace-nowrap">
                    <div className="flex flex-col">
                      <BiDiText className="text-xs font-medium text-text-primary">
                        {c.phone}
                      </BiDiText>
                      {c.secondary_phone && (
                        <BiDiText className="text-xs text-text-muted">
                          {c.secondary_phone}
                        </BiDiText>
                      )}
                    </div>
                  </td>

                  <td className="py-sm px-sm whitespace-nowrap">
                    {c.cin ? (
                      <span className="px-xs py-0.5 rounded-sm bg-muted border border-border-subtle text-xs text-text-secondary inline-block">
                        <BiDiText>{c.cin}</BiDiText>
                      </span>
                    ) : (
                      <span className="text-xs text-text-muted">—</span>
                    )}
                  </td>

                  <td className="py-sm px-xs text-center whitespace-nowrap">
                    <span className="font-mono text-xs font-semibold text-text-primary tabular-nums">
                      {c.eventsCount}
                    </span>
                  </td>

                  <td className="py-sm px-sm text-end whitespace-nowrap">
                    <MoneyAmount
                      millimes={c.totalBilledMillimes}
                      compact
                      className="text-xs font-semibold text-text-primary"
                    />
                  </td>

                  <td className="py-sm px-sm text-end whitespace-nowrap">
                    <MoneyAmount
                      millimes={c.balanceDueMillimes}
                      compact
                      className={
                        c.balanceDueMillimes > 0
                          ? 'text-xs font-semibold text-warning'
                          : 'text-xs font-semibold text-success'
                      }
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
