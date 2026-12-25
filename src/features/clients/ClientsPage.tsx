import { useMemo, useState } from 'react';
import { Funnel, MagnifyingGlass, Plus } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { useSearchParams } from 'react-router-dom';
import { useAuth } from '@/features/auth/AuthContext';
import { Button, Skeleton } from '@/components/ui';
import { useClientsWorkspace } from './useClients';
import { ClientsTable } from './components/ClientsTable';
import { ClientProfilePanel } from './components/ClientProfilePanel';
import { ClientFormModal } from './components/ClientFormModal';

export function ClientsPage() {
  const { t } = useTranslation('clients');
  const { appRole } = useAuth();
  const canEdit = appRole === 'admin' || appRole === 'reception';
  const [searchParams, setSearchParams] = useSearchParams();

  const [searchQuery, setSearchQuery] = useState('');
  const [unpaidOnly, setUnpaidOnly] = useState(false);
  const [selectedClientId, setSelectedClientId] = useState<string | null>(
    searchParams.get('client')
  );

  const clientsQuery = useClientsWorkspace();
  const allClients = clientsQuery.data ?? [];

  const filteredClients = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allClients.filter((c) => {
      if (unpaidOnly && c.balanceDueMillimes <= 0) return false;
      if (!q) return true;
      return (
        c.full_name.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        (c.secondary_phone ?? '').toLowerCase().includes(q) ||
        (c.cin ?? '').toLowerCase().includes(q) ||
        (c.email ?? '').toLowerCase().includes(q)
      );
    });
  }, [allClients, searchQuery, unpaidOnly]);

  const activeClient = useMemo(() => {
    if (selectedClientId) {
      const match = filteredClients.find((c) => c.id === selectedClientId);
      if (match) return match;
    }
    return filteredClients[0] ?? null;
  }, [filteredClients, selectedClientId]);

  const actionParam = searchParams.get('action');
  const editParam = searchParams.get('edit');
  const editingClient = editParam
    ? allClients.find((c) => c.id === editParam) ?? null
    : null;
  const isModalOpen = canEdit && (actionParam === 'new' || Boolean(editingClient));

  const openCreate = () => {
    const next = new URLSearchParams(searchParams);
    next.set('action', 'new');
    next.delete('edit');
    setSearchParams(next, { replace: true });
  };

  const openEdit = (clientId: string) => {
    const next = new URLSearchParams(searchParams);
    next.set('edit', clientId);
    next.delete('action');
    setSearchParams(next, { replace: true });
  };

  const closeModal = () => {
    const next = new URLSearchParams(searchParams);
    next.delete('action');
    next.delete('edit');
    setSearchParams(next, { replace: true });
  };

  return (
    <div className="flex flex-col gap-lg">
      {/* Page Header & Search Strip */}
      <div className="flex flex-wrap items-center justify-between gap-sm">
        <div className="flex items-center gap-sm">
          <h1 className="text-[22px] leading-[1.3] font-semibold text-text-primary whitespace-nowrap">
            {t('title')}
          </h1>
          <span className="inline-flex items-center px-sm py-xs rounded-full bg-muted text-text-primary border border-border-default font-mono text-xs font-semibold tabular-nums">
            {allClients.length}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-sm">
          <div className="relative w-full sm:w-64">
            <MagnifyingGlass
              size={16}
              weight="regular"
              aria-hidden="true"
              className="text-text-muted absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('filters.searchPlaceholder')}
              aria-label={t('filters.searchPlaceholder')}
              className="w-full ps-9 pe-3 py-xs min-h-10 rounded-sm border border-border-default bg-surface text-text-primary text-sm focus:border-accent-gold focus:outline-none focus:ring-1 focus:ring-accent-gold"
            />
          </div>

          <button
            type="button"
            aria-pressed={unpaidOnly}
            onClick={() => setUnpaidOnly((v) => !v)}
            className={[
              'inline-flex items-center gap-xs px-md py-xs min-h-10 rounded-full border text-xs font-semibold whitespace-nowrap cursor-pointer',
              'transition-colors duration-150 ease-out motion-reduce:transition-none',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold',
              unpaidOnly
                ? 'bg-warning-soft text-warning border-warning-border'
                : 'bg-surface text-text-secondary border-border-default hover:bg-muted',
            ].join(' ')}
          >
            <Funnel size={15} weight="regular" aria-hidden="true" />
            <span>{t('filters.unpaidOnly')}</span>
          </button>

          {canEdit && (
            <Button
              variant="primary"
              startIcon={<Plus size={16} weight="regular" aria-hidden="true" />}
              onClick={openCreate}
            >
              {t('actions.newClient')}
            </Button>
          )}
        </div>
      </div>

      {/* Master-Detail Workspace (8 cols / 4 cols) */}
      {clientsQuery.isLoading ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-lg">
          <Skeleton className="lg:col-span-8 h-[420px] w-full rounded-md" />
          <Skeleton className="lg:col-span-4 h-[420px] w-full rounded-md" />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-lg items-start">
          <div className="lg:col-span-8 min-w-0">
            <ClientsTable
              clients={filteredClients}
              selectedClientId={activeClient?.id ?? null}
              onSelect={setSelectedClientId}
            />
          </div>
          <div className="lg:col-span-4 min-w-0">
            <ClientProfilePanel
              client={activeClient}
              canEdit={canEdit}
              onEdit={(c) => openEdit(c.id)}
            />
          </div>
        </div>
      )}

      {/* Add / Edit Client Modal */}
      <ClientFormModal
        open={isModalOpen}
        onClose={closeModal}
        editingClient={editingClient}
        onSaved={(saved) => setSelectedClientId(saved.id)}
      />
    </div>
  );
}
