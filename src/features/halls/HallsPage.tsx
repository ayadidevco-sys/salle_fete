import { useState } from 'react';
import { Plus } from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/features/auth/AuthContext';
import type { HallWithDetails } from '@/types/database';
import { Button, EmptyState, Skeleton, useToast } from '@/components/ui';
import { useHallsWorkspace, useToggleHallActive } from './useHalls';
import { HallCard } from './components/HallCard';
import { HallEditorDrawer } from './components/HallEditorDrawer';

export function HallsPage() {
  const { t } = useTranslation(['halls', 'common']);
  const { appRole } = useAuth();
  const isAdmin = appRole === 'admin';
  const { showToast } = useToast();

  const [showArchived, setShowArchived] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingHall, setEditingHall] = useState<HallWithDetails | null>(null);

  const hallsQuery = useHallsWorkspace(true);
  const toggleActive = useToggleHallActive();

  const allHalls = hallsQuery.data?.halls ?? [];
  const amenities = hallsQuery.data?.amenities ?? [];
  const visibleHalls = showArchived ? allHalls : allHalls.filter((h) => h.is_active);

  const openCreate = () => {
    setEditingHall(null);
    setDrawerOpen(true);
  };

  const openEdit = (hall: HallWithDetails) => {
    setEditingHall(hall);
    setDrawerOpen(true);
  };

  const handleToggleArchive = async (hall: HallWithDetails) => {
    try {
      const updated = await toggleActive.mutateAsync({
        hallId: hall.id,
        isActive: !hall.is_active,
      });
      showToast(
        t(updated.is_active ? 'halls:toasts.restored' : 'halls:toasts.archived', {
          name: updated.name,
        }),
        'success'
      );
    } catch {
      showToast(t('common:errors.generic'), 'danger');
    }
  };

  return (
    <div className="flex flex-col gap-lg">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-sm">
        <h1 className="text-[22px] leading-[1.3] font-semibold text-text-primary whitespace-nowrap">
          {t('halls:title')}
        </h1>

        <div className="flex flex-wrap items-center gap-sm">
          <label className="inline-flex items-center gap-xs px-sm py-xs min-h-10 rounded-sm bg-surface border border-border-default cursor-pointer select-none">
            <input
              type="checkbox"
              checked={showArchived}
              onChange={(e) => setShowArchived(e.target.checked)}
              className="rounded-sm border-border-default accent-accent-gold"
            />
            <span className="text-xs font-semibold text-text-secondary whitespace-nowrap">
              {t('halls:actions.showArchived')}
            </span>
          </label>

          {isAdmin && (
            <Button
              variant="primary"
              startIcon={<Plus size={16} weight="regular" aria-hidden="true" />}
              onClick={openCreate}
            >
              {t('halls:actions.addHall')}
            </Button>
          )}
        </div>
      </div>

      {/* 2-Column Hall Cards Grid */}
      {hallsQuery.isLoading ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-lg">
          <Skeleton className="h-[320px] w-full rounded-md" />
          <Skeleton className="h-[320px] w-full rounded-md" />
        </div>
      ) : visibleHalls.length === 0 ? (
        <div className="bg-surface border border-border-default rounded-md p-xl shadow-[0_1px_2px_rgba(12,10,9,0.04)]">
          <EmptyState
            title={t('halls:card.emptyTitle')}
            description={t('halls:card.emptyDescription')}
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-lg items-stretch">
          {visibleHalls.map((hall) => (
            <HallCard
              key={hall.id}
              hall={hall}
              isAdmin={isAdmin}
              onEdit={openEdit}
              onToggleArchive={(h) => void handleToggleArchive(h)}
            />
          ))}
        </div>
      )}

      {/* Hall Editor Drawer */}
      <HallEditorDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        editingHall={editingHall}
        amenities={amenities}
        nextSortOrder={allHalls.length}
      />
    </div>
  );
}
