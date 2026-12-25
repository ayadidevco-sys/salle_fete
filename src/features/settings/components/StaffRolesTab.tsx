import {
  Check,
  LockSimple,
  Minus,
  UsersThree,
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '@/features/auth/AuthContext';
import type { AppRole } from '@/types/database';
import { Badge, BiDiText, Select, useToast } from '@/components/ui';
import { useStaffListQuery, useUpdateStaffProfile } from '../useSettings';

const PERMISSIONS_MATRIX: Array<{
  key: string;
  admin: boolean;
  reception: boolean;
  accountant: boolean;
}> = [
  { key: 'permContracts', admin: true, reception: true, accountant: false },
  { key: 'permPayments', admin: true, reception: true, accountant: false },
  { key: 'permRates', admin: true, reception: false, accountant: false },
  { key: 'permDelete', admin: true, reception: false, accountant: false },
  { key: 'permAdmin', admin: true, reception: false, accountant: false },
];

export function StaffRolesTab() {
  const { t } = useTranslation(['settings', 'common']);
  const { user } = useAuth();
  const { showToast } = useToast();
  const staffQuery = useStaffListQuery();
  const updateStaff = useUpdateStaffProfile();

  const staff = staffQuery.data ?? [];
  const activeCount = staff.filter((s) => s.is_active).length;

  const handleRoleChange = async (firebaseUid: string, app_role: AppRole) => {
    try {
      await updateStaff.mutateAsync({ firebaseUid, app_role });
      showToast(t('settings:toasts.staffUpdated'), 'success');
    } catch {
      showToast(t('settings:toasts.saveFailed'), 'danger');
    }
  };

  const handleToggleActive = async (firebaseUid: string, nextActive: boolean) => {
    try {
      await updateStaff.mutateAsync({ firebaseUid, is_active: nextActive });
      showToast(t('settings:toasts.staffUpdated'), 'success');
    } catch {
      showToast(t('settings:toasts.saveFailed'), 'danger');
    }
  };

  const getInitials = (name: string) =>
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((p) => p[0]?.toUpperCase() ?? '')
      .join('') || '?';

  return (
    <div className="flex flex-col gap-lg">
      {/* Staff Accounts Table */}
      <section className="bg-surface border border-border-default rounded-md p-lg shadow-[0_1px_2px_rgba(12,10,9,0.04)] flex flex-col gap-md">
        <header className="flex flex-wrap items-center justify-between gap-sm pb-md border-b border-border-subtle">
          <div className="flex items-center gap-sm">
            <UsersThree size={20} weight="regular" aria-hidden="true" className="text-accent-gold" />
            <div>
              <h2 className="text-base font-semibold text-text-primary">
                {t('settings:team.title')}
              </h2>
              <p className="text-xs text-text-secondary">{t('settings:team.subtitle')}</p>
            </div>
          </div>
          <span className="px-sm py-xs rounded-full bg-muted border border-border-default font-mono text-xs font-semibold text-text-secondary tabular-nums">
            {t('settings:team.activeRatio', { active: activeCount, total: staff.length })}
          </span>
        </header>

        <div className="overflow-x-auto">
          <table className="w-full text-start border-collapse">
            <thead>
              <tr className="bg-muted border-b border-border-default text-xs font-semibold uppercase tracking-wider text-text-muted">
                <th className="py-sm px-md text-start">{t('settings:team.colMember')}</th>
                <th className="py-sm px-md text-start">{t('settings:team.colEmail')}</th>
                <th className="py-sm px-md text-start">{t('settings:team.colRole')}</th>
                <th className="py-sm px-md text-start">{t('settings:team.colLang')}</th>
                <th className="py-sm px-md text-start">{t('settings:team.colStatus')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {staff.map((member) => {
                const isSelf = member.firebase_uid === user?.uid;
                return (
                  <tr key={member.firebase_uid}>
                    <td className="py-md px-md whitespace-nowrap">
                      <div className="flex items-center gap-sm">
                        <span className="w-9 h-9 rounded-full bg-accent-gold-soft text-accent-gold border border-accent-gold-border flex items-center justify-center shrink-0 text-xs font-semibold">
                          {getInitials(member.full_name)}
                        </span>
                        <div>
                          <p className="text-xs font-semibold text-text-primary">
                            {member.full_name}
                          </p>
                          {isSelf && (
                            <span className="text-[11px] text-accent-gold font-medium">
                              {t('settings:team.selfHint')}
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="py-md px-md whitespace-nowrap">
                      <BiDiText className="text-xs text-text-secondary">{member.email}</BiDiText>
                    </td>
                    <td className="py-md px-md min-w-[150px]">
                      <Select
                        aria-label={t('settings:team.colRole')}
                        disabled={isSelf}
                        value={member.app_role}
                        onChange={(e) =>
                          void handleRoleChange(member.firebase_uid, e.target.value as AppRole)
                        }
                        options={[
                          { value: 'admin', label: t('common:roles.admin') },
                          { value: 'reception', label: t('common:roles.reception') },
                          { value: 'accountant', label: t('common:roles.accountant') },
                        ]}
                      />
                    </td>
                    <td className="py-md px-md whitespace-nowrap">
                      <Badge variant="neutral">
                        {member.preferred_lang === 'ar' ? 'العربية' : 'FR'}
                      </Badge>
                    </td>
                    <td className="py-md px-md whitespace-nowrap">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={member.is_active}
                        disabled={isSelf}
                        onClick={() =>
                          void handleToggleActive(member.firebase_uid, !member.is_active)
                        }
                        className={[
                          'inline-flex items-center gap-xs rounded-full',
                          'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold',
                          isSelf ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer',
                        ].join(' ')}
                      >
                        <span
                          className={[
                            'w-10 h-6 rounded-full p-0.5 flex items-center transition-colors duration-150 ease-out motion-reduce:transition-none',
                            member.is_active
                              ? 'bg-accent-gold justify-end'
                              : 'bg-border-default justify-start',
                          ].join(' ')}
                        >
                          <span className="w-5 h-5 rounded-full bg-surface shadow-sm" />
                        </span>
                        <span
                          className={[
                            'text-xs font-semibold',
                            member.is_active ? 'text-success' : 'text-text-muted',
                          ].join(' ')}
                        >
                          {member.is_active
                            ? t('settings:team.active')
                            : t('settings:team.inactive')}
                        </span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* RBAC Matrix */}
      <section className="bg-surface border border-border-default rounded-md p-lg shadow-[0_1px_2px_rgba(12,10,9,0.04)] flex flex-col gap-md">
        <header className="flex items-center gap-sm pb-md border-b border-border-subtle">
          <LockSimple size={20} weight="regular" aria-hidden="true" className="text-accent-gold" />
          <div>
            <h2 className="text-base font-semibold text-text-primary">
              {t('settings:team.matrixTitle')}
            </h2>
            <p className="text-xs text-text-secondary">{t('settings:team.matrixSubtitle')}</p>
          </div>
        </header>

        <div className="overflow-x-auto">
          <table className="w-full text-start border-collapse">
            <thead>
              <tr className="bg-muted border-b border-border-default text-xs font-semibold uppercase tracking-wider">
                <th className="py-sm px-md text-start text-text-muted">
                  {t('settings:team.colPermission')}
                </th>
                <th className="py-sm px-md text-center text-accent-gold">
                  {t('common:roles.admin')}
                </th>
                <th className="py-sm px-md text-center text-hall-emerald">
                  {t('common:roles.reception')}
                </th>
                <th className="py-sm px-md text-center text-accent-navy">
                  {t('common:roles.accountant')}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle">
              {PERMISSIONS_MATRIX.map((row) => (
                <tr key={row.key}>
                  <td className="py-md px-md text-sm text-text-primary">
                    {t(`settings:team.${row.key}`)}
                  </td>
                  {(['admin', 'reception', 'accountant'] as const).map((role) => (
                    <td key={role} className="py-md px-md text-center">
                      {row[role] ? (
                        <Check
                          size={18}
                          weight="regular"
                          aria-hidden="true"
                          className="text-success inline-block"
                        />
                      ) : (
                        <Minus
                          size={18}
                          weight="regular"
                          aria-hidden="true"
                          className="text-text-muted inline-block"
                        />
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
