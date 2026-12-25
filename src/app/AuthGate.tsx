import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowsClockwise, LockSimple } from '@phosphor-icons/react';
import { useAuth } from '@/features/auth/AuthContext';
import type { AppRole } from '@/types/database';
import { EmptyState } from '@/components/ui';

export interface AuthGateProps {
  children: ReactNode;
  allowedRoles?: AppRole[];
}

/**
 * Blocks protected routes and guarantees zero Supabase queries execute
 * until Firebase Auth confirms a signed-in user with `role: 'authenticated'`
 * AND an active `staff_profiles` record.
 */
export function AuthGate({ children, allowedRoles }: AuthGateProps) {
  const { t } = useTranslation('auth');
  const { isLoading, isAuthenticated, appRole } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-canvas flex flex-col items-center justify-center gap-md p-lg">
        <ArrowsClockwise
          size={28}
          weight="regular"
          aria-hidden="true"
          className="text-accent-gold animate-spin motion-reduce:animate-none"
        />
        <p className="text-sm font-medium text-text-secondary">{t('gate.checking')}</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    const redirect = encodeURIComponent(`${location.pathname}${location.search}`);
    return <Navigate to={`/login?redirect=${redirect}`} replace />;
  }

  if (allowedRoles && (!appRole || !allowedRoles.includes(appRole))) {
    return (
      <div className="p-xl">
        <div className="bg-surface border border-border-default rounded-md p-lg max-w-[32rem] mx-auto">
          <EmptyState
            icon={<LockSimple size={24} weight="regular" aria-hidden="true" className="text-warning" />}
            title={t('shell.accessDeniedTitle')}
            description={t('shell.accessDeniedDescription')}
          />
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
