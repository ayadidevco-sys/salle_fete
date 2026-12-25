import { useMemo, useState } from 'react';
import {
  CalendarCheck,
  CaretRight,
  CheckCircle,
  Clock,
  Coins,
  HandCoins,
  HourglassMedium,
  Plus,
  WarningCircle,
} from '@phosphor-icons/react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { useAuth } from '@/features/auth/AuthContext';
import type { AppLang } from '@/types/database';
import { Badge, BiDiText, MoneyAmount, Select, Skeleton } from '@/components/ui';
import { formatDateLocalized, formatMonthYear, getLocalizedField } from '@/utils/i18nHelpers';
import { CashflowBarChart, HallDistributionChart } from './components/DashboardCharts';
import { useDashboardMetrics } from './useDashboardMetrics';

function buildDashboardMonthOptions(): string[] {
  const list: string[] = [];
  const now = new Date();
  for (let offset = -5; offset <= 3; offset += 1) {
    const d = new Date(now.getFullYear(), now.getMonth() + offset, 1);
    list.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`);
  }
  return list.reverse();
}

export function DashboardPage() {
  const { t, i18n } = useTranslation(['dashboard', 'common']);
  const lang: AppLang = i18n.language === 'ar' ? 'ar' : 'fr';
  const { appRole } = useAuth();
  const canCreateBooking = appRole === 'admin' || appRole === 'reception';

  const currentMonthKey = useMemo(() => new Date().toISOString().slice(0, 7), []);
  const monthOptions = useMemo(() => buildDashboardMonthOptions(), []);
  const [selectedMonth, setSelectedMonth] = useState(currentMonthKey);

  const { isLoading, metrics } = useDashboardMetrics(selectedMonth, lang);

  return (
    <div className="flex flex-col gap-lg">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-sm">
        <h1 className="text-[22px] leading-[1.3] font-semibold text-text-primary whitespace-nowrap">
          {t('dashboard:title')}
        </h1>

        <div className="flex flex-wrap items-center gap-sm">
          <div className="min-w-[170px]">
            <Select
              aria-label={t('dashboard:monthLabel')}
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              options={monthOptions.map((mk) => {
                const [y, m] = mk.split('-');
                return { value: mk, label: formatMonthYear(Number(y), Number(m), lang) };
              })}
            />
          </div>

          {canCreateBooking && (
            <Link
              to="/bookings?action=new"
              className="inline-flex items-center justify-center gap-sm px-md py-xs min-h-10 rounded-sm bg-accent-gold text-on-accent-gold hover:bg-accent-gold-hover text-xs font-semibold whitespace-nowrap transition-colors duration-150 ease-out motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold focus-visible:ring-offset-2"
            >
              <Plus size={16} weight="regular" aria-hidden="true" />
              <span>{t('dashboard:newContract')}</span>
            </Link>
          )}
        </div>
      </div>

      {/* KPI Summary Row */}
      {isLoading || !metrics ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-md">
          <Skeleton className="h-[136px] rounded-md" />
          <Skeleton className="h-[136px] rounded-md" />
          <Skeleton className="h-[136px] rounded-md" />
          <Skeleton className="h-[136px] rounded-md" />
        </div>
      ) : (
        <>
          <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-md items-stretch">
            {/* Revenue */}
            <article
              className="dashboard-animate-in bg-surface border border-border-default rounded-md p-lg shadow-[0_1px_2px_rgba(12,10,9,0.04)] flex flex-col justify-between gap-md"
              style={{ animationDelay: '0ms' }}
            >
              <header className="flex items-center justify-between gap-sm">
                <h2 className="text-xs font-semibold text-text-muted">{t('dashboard:kpi.revenue')}</h2>
                <Coins size={20} weight="regular" aria-hidden="true" className="text-accent-gold shrink-0" />
              </header>
              <MoneyAmount
                millimes={metrics.revenueMillimes}
                compact
                className="text-[22px] font-bold text-text-primary"
              />
              <p className="text-xs text-text-secondary">
                {t('dashboard:kpi.revenueCount', { count: metrics.activeContractsCount })}
              </p>
            </article>

            {/* Collected */}
            <article
              className="dashboard-animate-in bg-surface border border-border-default rounded-md p-lg shadow-[0_1px_2px_rgba(12,10,9,0.04)] flex flex-col justify-between gap-md"
              style={{ animationDelay: '40ms' }}
            >
              <header className="flex items-center justify-between gap-sm">
                <h2 className="text-xs font-semibold text-text-muted">{t('dashboard:kpi.collected')}</h2>
                <HandCoins size={20} weight="regular" aria-hidden="true" className="text-success shrink-0" />
              </header>
              <MoneyAmount
                millimes={metrics.monthCollectedMillimes}
                compact
                className="text-[22px] font-bold text-success"
              />
              <div className="flex flex-col gap-xs">
                <div
                  className="w-full h-2 rounded-full bg-muted overflow-hidden"
                  role="progressbar"
                  aria-valuenow={metrics.collectedPct}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div
                    className="h-full w-full rounded-full bg-success transition-transform duration-700 ease-out motion-reduce:transition-none"
                    style={{
                      transformOrigin: lang === 'ar' ? 'right center' : 'left center',
                      transform: `scaleX(${metrics.collectedPct / 100})`,
                    }}
                  />
                </div>
                <p className="text-xs font-semibold text-text-secondary">
                  {t('dashboard:kpi.collectedPct', { pct: metrics.collectedPct })}
                </p>
              </div>
            </article>

            {/* Balance Due */}
            <article
              className="dashboard-animate-in bg-surface border border-border-default rounded-md p-lg shadow-[0_1px_2px_rgba(12,10,9,0.04)] flex flex-col justify-between gap-md"
              style={{ animationDelay: '80ms' }}
            >
              <header className="flex items-center justify-between gap-sm">
                <h2 className="text-xs font-semibold text-text-muted">{t('dashboard:kpi.balanceDue')}</h2>
                <HourglassMedium size={20} weight="regular" aria-hidden="true" className="text-warning shrink-0" />
              </header>
              <MoneyAmount
                millimes={metrics.balanceDueMillimes}
                compact
                className="text-[22px] font-bold text-warning"
              />
              <div>
                <Badge variant="warning">
                  <Clock size={14} weight="fill" aria-hidden="true" />
                  <span>{t('dashboard:kpi.unpaidCount', { count: metrics.unpaidContractsCount })}</span>
                </Badge>
              </div>
            </article>

            {/* Occupancy */}
            <article
              className="dashboard-animate-in bg-surface border border-border-default rounded-md p-lg shadow-[0_1px_2px_rgba(12,10,9,0.04)] flex flex-col justify-between gap-md"
              style={{ animationDelay: '120ms' }}
            >
              <header className="flex items-center justify-between gap-sm">
                <h2 className="text-xs font-semibold text-text-muted">{t('dashboard:kpi.occupancy')}</h2>
                <CalendarCheck size={20} weight="regular" aria-hidden="true" className="text-accent-navy shrink-0" />
              </header>
              <div className="flex items-baseline justify-between gap-sm">
                <span dir="ltr" className="font-mono text-[22px] font-bold text-text-primary tabular-nums">
                  {metrics.occupancyPct}%
                </span>
                <span className="text-xs text-text-muted whitespace-nowrap">
                  {t('dashboard:kpi.expensesLabel')}:{' '}
                  <MoneyAmount millimes={metrics.monthExpensesMillimes} compact className="text-xs font-semibold text-text-primary" />
                </span>
              </div>
              <p className="text-xs text-text-secondary">
                {t('dashboard:kpi.occupancySlots', {
                  used: metrics.usedSlots,
                  total: metrics.totalSlots,
                })}
              </p>
            </article>
          </section>

          {/* Analytics Row (8 / 4) */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-lg items-stretch">
            <CashflowBarChart
              data={metrics.cashflow}
              lang={lang}
              animationKey={`${selectedMonth}-${lang}`}
            />
            <HallDistributionChart
              slices={metrics.hallSlices}
              totalRevenueMillimes={metrics.revenueMillimes}
              lang={lang}
              animationKey={`${selectedMonth}-${lang}`}
            />
          </section>

          {/* Operations Row (8 / 4) */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-lg items-stretch">
            {/* Upcoming Events Table */}
            <article
              className="dashboard-animate-in lg:col-span-8 bg-surface border border-border-default rounded-md shadow-[0_1px_2px_rgba(12,10,9,0.04)] flex flex-col overflow-hidden min-w-0"
              style={{ animationDelay: '220ms' }}
            >
              <header className="px-lg py-md border-b border-border-subtle flex items-center justify-between gap-md">
                <div>
                  <h2 className="text-base font-semibold text-text-primary">
                    {t('dashboard:upcoming.title')}
                  </h2>
                  <p className="text-xs text-text-muted">{t('dashboard:upcoming.subtitle')}</p>
                </div>
                <Link
                  to="/bookings"
                  className="inline-flex items-center gap-xs text-xs font-semibold text-accent-gold hover:text-accent-gold-hover whitespace-nowrap"
                >
                  <span>{t('dashboard:upcoming.viewAll')}</span>
                  <CaretRight size={15} weight="regular" aria-hidden="true" className="rtl:scale-x-[-1]" />
                </Link>
              </header>

              {metrics.upcomingEvents.length === 0 ? (
                <p className="text-xs text-text-muted p-lg">{t('dashboard:upcoming.empty')}</p>
              ) : (
                <div className="overflow-x-auto flex-1">
                  <table className="w-full text-start border-collapse">
                    <thead className="bg-muted border-b border-border-default text-xs font-semibold text-text-muted">
                      <tr>
                        <th className="px-md py-sm text-start whitespace-nowrap">
                          {t('dashboard:upcoming.colDate')}
                        </th>
                        <th className="px-md py-sm text-start whitespace-nowrap">
                          {t('dashboard:upcoming.colClientHall')}
                        </th>
                        <th className="px-md py-sm text-start whitespace-nowrap">
                          {t('dashboard:upcoming.colType')}
                        </th>
                        <th className="px-md py-sm text-end whitespace-nowrap">
                          {t('dashboard:upcoming.colAmounts')}
                        </th>
                        <th className="px-md py-sm text-start whitespace-nowrap">
                          {t('dashboard:upcoming.colStatus')}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border-subtle">
                      {metrics.upcomingEvents.map((ev) => {
                        const isSettled = ev.balance_due_millimes <= 0;
                        return (
                          <tr key={ev.id} className="hover:bg-canvas">
                            <td className="px-md py-sm whitespace-nowrap">
                              <div className="flex flex-col gap-0.5">
                                <BiDiText className="text-xs font-semibold text-text-primary">
                                  {formatDateLocalized(ev.event_date, lang, { short: true })}
                                </BiDiText>
                                <span className="text-[11px] text-text-muted">
                                  {t(`common:timeSlots.${ev.time_slot}`)}
                                </span>
                              </div>
                            </td>
                            <td className="px-md py-sm">
                              <Link
                                to={`/bookings?contract=${ev.id}`}
                                className="flex flex-col gap-0.5 hover:text-accent-gold"
                              >
                                <span className="text-xs font-semibold text-text-primary whitespace-nowrap">
                                  {ev.client?.full_name ?? '—'}
                                </span>
                                <span className="inline-flex items-center gap-xs text-xs text-text-muted whitespace-nowrap">
                                  <span
                                    aria-hidden="true"
                                    className="w-2.5 h-2.5 rounded-full shrink-0"
                                    style={{ backgroundColor: ev.hall?.color_hex ?? 'var(--color-hall-brass)' }}
                                  />
                                  <span>
                                    {ev.hall
                                      ? getLocalizedField(ev.hall.name, ev.hall.name_ar, lang)
                                      : '—'}
                                  </span>
                                </span>
                              </Link>
                            </td>
                            <td className="px-md py-sm text-xs text-text-secondary whitespace-nowrap">
                              {t(`common:eventTypes.${ev.event_type}`)}
                            </td>
                            <td className="px-md py-sm text-end whitespace-nowrap">
                              <div className="flex flex-col items-end gap-0.5">
                                <MoneyAmount millimes={ev.total_price_millimes} compact className="text-xs font-semibold text-text-primary" />
                                <span className="text-[11px] inline-flex items-center gap-1">
                                  <span className="text-text-muted">{t('dashboard:upcoming.remainingPrefix')}</span>
                                  <MoneyAmount
                                    millimes={Math.max(0, ev.balance_due_millimes)}
                                    compact
                                    className={isSettled ? 'text-[11px] font-semibold text-success' : 'text-[11px] font-semibold text-warning'}
                                  />
                                </span>
                              </div>
                            </td>
                            <td className="px-md py-sm whitespace-nowrap">
                              <Badge variant={isSettled ? 'success' : 'warning'}>
                                {isSettled ? (
                                  <CheckCircle size={13} weight="fill" aria-hidden="true" />
                                ) : (
                                  <Clock size={13} weight="fill" aria-hidden="true" />
                                )}
                                <span>
                                  {isSettled
                                    ? t('dashboard:upcoming.settled')
                                    : t(`common:bookingStatuses.${ev.status}`)}
                                </span>
                              </Badge>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </article>

            {/* Treasury & Cheques Alerts */}
            <article
              className="dashboard-animate-in lg:col-span-4 bg-surface border border-border-default rounded-md p-lg shadow-[0_1px_2px_rgba(12,10,9,0.04)] flex flex-col gap-md min-w-0"
              style={{ animationDelay: '260ms' }}
            >
              <header className="flex items-start justify-between gap-sm pb-sm border-b border-border-subtle">
                <div>
                  <h2 className="text-base font-semibold text-text-primary">
                    {t('dashboard:alerts.title')}
                  </h2>
                  <p className="text-xs text-text-muted">{t('dashboard:alerts.subtitle')}</p>
                </div>
                <Link
                  to="/payments?tab=cheques"
                  className="text-xs font-semibold text-accent-gold hover:underline whitespace-nowrap"
                >
                  {t('dashboard:alerts.viewCheques')}
                </Link>
              </header>

              {metrics.alerts.length === 0 ? (
                <div className="flex items-center gap-sm p-md rounded-sm bg-success-soft border border-success-border text-success text-xs font-medium">
                  <CheckCircle size={18} weight="fill" aria-hidden="true" className="shrink-0" />
                  <span>{t('dashboard:alerts.allClear')}</span>
                </div>
              ) : (
                <ul className="flex flex-col gap-xs">
                  {metrics.alerts.map((a) => {
                    const isDanger = a.kind === 'bounced';
                    return (
                      <li key={a.id}>
                        <Link
                          to={a.href}
                          className={[
                            'flex items-start justify-between gap-sm p-sm rounded-sm border transition-colors duration-150 ease-out motion-reduce:transition-none',
                            isDanger
                              ? 'bg-danger-soft border-danger-border hover:border-danger'
                              : 'bg-warning-soft border-warning-border hover:border-warning',
                          ].join(' ')}
                        >
                          <div className="flex items-start gap-sm min-w-0">
                            <WarningCircle
                              size={16}
                              weight="fill"
                              aria-hidden="true"
                              className={['shrink-0 mt-0.5', isDanger ? 'text-danger' : 'text-warning'].join(' ')}
                            />
                            <div className="min-w-0">
                              <p className="text-xs font-semibold text-text-primary truncate">
                                {a.kind === 'bounced'
                                  ? t('dashboard:alerts.bouncedLabel')
                                  : a.kind === 'chequeDue'
                                    ? t('dashboard:alerts.dueSoonLabel')
                                    : t('dashboard:alerts.unpaidBooking')}{' '}
                                · <BiDiText>{a.title}</BiDiText>
                              </p>
                              <p className="text-[11px] text-text-secondary truncate">
                                {a.subtitle} · {formatDateLocalized(a.date, lang, { short: true })}
                              </p>
                            </div>
                          </div>
                          <MoneyAmount
                            millimes={a.amountMillimes}
                            compact
                            className={['text-xs font-bold shrink-0', isDanger ? 'text-danger' : 'text-warning'].join(' ')}
                          />
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </article>
          </section>
        </>
      )}
    </div>
  );
}
