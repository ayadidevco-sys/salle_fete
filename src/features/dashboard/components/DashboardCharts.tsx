import { useEffect, useId, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { AppLang } from '@/types/database';
import { MoneyAmount } from '@/components/ui';
import type { HallRevenueSlice, MonthlyCashflowPoint } from '../useDashboardMetrics';

type CashflowSeriesKey = 'revenue' | 'collected' | 'expenses';

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return reduced;
}

function formatAxisTnd(value: number): string {
  if (value === 0) return '0';
  if (Math.abs(value) >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
  if (Math.abs(value) >= 1_000) {
    const k = value / 1_000;
    return `${Number.isInteger(k) ? k : k.toFixed(1)}k`;
  }
  return String(Math.round(value));
}

function formatTooltipTnd(value: number, lang: AppLang): string {
  const num = new Intl.NumberFormat('fr-TN', { maximumFractionDigits: 0 })
    .format(Math.round(value))
    .replace(/\u202F|\u00A0/g, ' ');
  return lang === 'ar' ? `${num} د.ت` : `${num} TND`;
}

interface CashflowTooltipProps {
  active?: boolean;
  label?: string;
  payload?: Array<{
    dataKey?: string;
    name?: string;
    value?: number;
    color?: string;
  }>;
  lang: AppLang;
  netLabel: string;
}

function CashflowTooltip({ active, label, payload, lang, netLabel }: CashflowTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;

  const collectedItem = payload.find((p) => p.dataKey === 'collected');
  const expensesItem = payload.find((p) => p.dataKey === 'expenses');
  const showNet = collectedItem !== undefined || expensesItem !== undefined;
  const netVal = Number(collectedItem?.value ?? 0) - Number(expensesItem?.value ?? 0);

  return (
    <div
      dir={lang === 'ar' ? 'rtl' : 'ltr'}
      className="bg-surface/95 backdrop-blur-sm border border-border-default rounded-md px-3.5 py-2.5 shadow-[0_8px_24px_rgba(12,10,9,0.10)] min-w-[200px] text-xs"
    >
      <p className="font-semibold text-text-primary pb-1.5 mb-1.5 border-b border-border-subtle">
        {label}
      </p>
      <div className="flex flex-col gap-1.5">
        {payload.map((entry) => {
          const swatchColor =
            entry.dataKey === 'revenue'
              ? 'var(--color-accent-navy)'
              : entry.dataKey === 'collected'
                ? 'var(--color-success)'
                : 'var(--color-text-muted)';
          return (
            <div key={entry.dataKey} className="flex items-center justify-between gap-md">
              <span className="inline-flex items-center gap-1.5 text-text-secondary">
                <span
                  aria-hidden="true"
                  className="w-2.5 h-2.5 rounded-full shrink-0"
                  style={{ backgroundColor: swatchColor }}
                />
                <span>{entry.name}</span>
              </span>
              <span dir="ltr" className="font-mono font-semibold text-text-primary tabular-nums whitespace-nowrap">
                {formatTooltipTnd(Number(entry.value ?? 0), lang)}
              </span>
            </div>
          );
        })}
        {showNet && (
          <div className="flex items-center justify-between gap-md pt-1.5 mt-0.5 border-t border-border-subtle">
            <span className="font-semibold text-text-primary">{netLabel}</span>
            <span
              dir="ltr"
              className={[
                'font-mono font-bold tabular-nums whitespace-nowrap',
                netVal >= 0 ? 'text-success' : 'text-danger',
              ].join(' ')}
            >
              {netVal > 0 ? '+' : ''}
              {formatTooltipTnd(netVal, lang)}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

export interface CashflowBarChartProps {
  data: MonthlyCashflowPoint[];
  lang: AppLang;
  animationKey: string;
}

export function CashflowBarChart({ data, lang, animationKey }: CashflowBarChartProps) {
  const { t } = useTranslation('dashboard');
  const reducedMotion = usePrefersReducedMotion();
  const uid = useId().replace(/:/g, '');
  const [hidden, setHidden] = useState<Record<CashflowSeriesKey, boolean>>({
    revenue: false,
    collected: false,
    expenses: false,
  });

  const seriesMeta: Array<{
    key: CashflowSeriesKey;
    label: string;
    colorVar: string;
    dotClass: string;
    gradId: string;
    delay: number;
  }> = [
    {
      key: 'revenue',
      label: t('charts.seriesRevenue'),
      colorVar: 'var(--color-accent-navy)',
      dotClass: 'bg-accent-navy',
      gradId: `cf-rev-${uid}`,
      delay: 0,
    },
    {
      key: 'collected',
      label: t('charts.seriesCollected'),
      colorVar: 'var(--color-success)',
      dotClass: 'bg-success',
      gradId: `cf-col-${uid}`,
      delay: 90,
    },
    {
      key: 'expenses',
      label: t('charts.seriesExpenses'),
      colorVar: 'var(--color-text-muted)',
      dotClass: 'bg-text-muted',
      gradId: `cf-exp-${uid}`,
      delay: 180,
    },
  ];

  const hasAnyValue = useMemo(
    () => data.some((d) => d.revenue > 0 || d.collected > 0 || d.expenses > 0),
    [data]
  );

  const toggleSeries = (key: CashflowSeriesKey) => {
    setHidden((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      // Prevent hiding every series at once
      if (next.revenue && next.collected && next.expenses) return prev;
      return next;
    });
  };

  return (
    <article
      className="dashboard-animate-in lg:col-span-8 bg-surface border border-border-default rounded-md p-lg shadow-[0_1px_2px_rgba(12,10,9,0.04)] flex flex-col justify-between gap-md min-w-0"
      style={{ animationDelay: '120ms' }}
    >
      <header className="flex flex-wrap items-start justify-between gap-md">
        <div>
          <h2 className="text-base font-semibold text-text-primary">
            {t('charts.cashflowTitle')}
          </h2>
          <p className="text-xs text-text-muted">
            {t('charts.cashflowSubtitle')} · {t('charts.toggleSeriesHint')}
          </p>
        </div>

        {/* Interactive Legend Filter Pills */}
        <div className="flex flex-wrap items-center gap-xs" role="group" aria-label={t('charts.cashflowTitle')}>
          {seriesMeta.map((s) => {
            const isActive = !hidden[s.key];
            return (
              <button
                key={s.key}
                type="button"
                aria-pressed={isActive}
                onClick={() => toggleSeries(s.key)}
                className={[
                  'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-semibold whitespace-nowrap cursor-pointer',
                  'transition-all duration-200 ease-out motion-reduce:transition-none',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-gold',
                  isActive
                    ? 'bg-surface border-border-default text-text-primary shadow-[0_1px_2px_rgba(12,10,9,0.04)] hover:bg-canvas'
                    : 'bg-muted/60 border-border-subtle text-text-muted opacity-55 hover:opacity-85',
                ].join(' ')}
              >
                <span
                  aria-hidden="true"
                  className={[
                    'w-2.5 h-2.5 rounded-full shrink-0 transition-transform duration-200 ease-out',
                    s.dotClass,
                    isActive ? 'scale-100' : 'scale-75',
                  ].join(' ')}
                />
                <span>{s.label}</span>
              </button>
            );
          })}
        </div>
      </header>

      {!hasAnyValue ? (
        <div className="w-full h-[268px] flex items-center justify-center rounded-sm bg-canvas border border-dashed border-border-subtle">
          <p className="text-xs text-text-muted">{t('charts.noCashflowData')}</p>
        </div>
      ) : (
        <div
          className="w-full h-[268px]"
          dir="ltr"
          role="img"
          aria-label={t('charts.cashflowTitle')}
        >
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              key={animationKey}
              data={data}
              barGap={5}
              barCategoryGap="24%"
              margin={{ top: 10, right: 8, left: 0, bottom: 2 }}
            >
              <defs>
                <linearGradient id={`cf-rev-${uid}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--color-accent-navy)" stopOpacity={1} />
                  <stop offset="100%" stopColor="var(--color-accent-navy)" stopOpacity={0.78} />
                </linearGradient>
                <linearGradient id={`cf-col-${uid}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--color-success)" stopOpacity={1} />
                  <stop offset="100%" stopColor="var(--color-success)" stopOpacity={0.76} />
                </linearGradient>
                <linearGradient id={`cf-exp-${uid}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="var(--color-text-muted)" stopOpacity={0.75} />
                  <stop offset="100%" stopColor="var(--color-text-muted)" stopOpacity={0.42} />
                </linearGradient>
              </defs>

              <CartesianGrid
                stroke="var(--color-border-subtle)"
                strokeDasharray="3 4"
                vertical={false}
              />
              <XAxis
                dataKey="label"
                tick={{ fill: 'var(--color-text-secondary)', fontSize: 12, fontWeight: 500 }}
                axisLine={{ stroke: 'var(--color-border-default)' }}
                tickLine={false}
                dy={6}
              />
              <YAxis
                domain={[0, 'auto']}
                tickFormatter={formatAxisTnd}
                tick={{ fill: 'var(--color-text-muted)', fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                width={46}
              />
              <Tooltip
                cursor={{ fill: 'var(--color-muted)', opacity: 0.55, radius: 6 }}
                content={
                  <CashflowTooltip
                    lang={lang}
                    netLabel={t('charts.netCashflow')}
                  />
                }
              />

              {seriesMeta.map(
                (s) =>
                  !hidden[s.key] && (
                    <Bar
                      key={s.key}
                      dataKey={s.key}
                      name={s.label}
                      fill={`url(#${s.gradId})`}
                      radius={[6, 6, 0, 0]}
                      maxBarSize={26}
                      isAnimationActive={!reducedMotion}
                      animationBegin={s.delay}
                      animationDuration={650}
                      animationEasing="ease-out"
                      activeBar={{
                        stroke: s.colorVar,
                        strokeWidth: 1.5,
                        fillOpacity: 1,
                      }}
                    />
                  )
              )}
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </article>
  );
}

interface DonutTooltipProps {
  active?: boolean;
  payload?: Array<{
    payload?: HallRevenueSlice;
  }>;
  lang: AppLang;
}

function DonutTooltip({ active, payload, lang }: DonutTooltipProps) {
  const slice = payload?.[0]?.payload;
  if (!active || !slice) return null;

  return (
    <div
      dir={lang === 'ar' ? 'rtl' : 'ltr'}
      className="bg-surface/95 backdrop-blur-sm border border-border-default rounded-md px-3 py-2 shadow-[0_8px_24px_rgba(12,10,9,0.10)] text-xs"
    >
      <div className="flex items-center gap-1.5 font-semibold text-text-primary">
        <span
          aria-hidden="true"
          className="w-2.5 h-2.5 rounded-full shrink-0"
          style={{ backgroundColor: slice.color }}
        />
        <span>{slice.name}</span>
      </div>
      <div className="mt-1 flex items-center gap-sm font-mono tabular-nums text-text-secondary">
        <span dir="ltr" className="font-semibold text-text-primary">
          {formatTooltipTnd(slice.revenueMillimes / 1000, lang)}
        </span>
        <span>·</span>
        <span>{slice.percentage}%</span>
      </div>
    </div>
  );
}

export interface HallDistributionChartProps {
  slices: HallRevenueSlice[];
  totalRevenueMillimes: number;
  lang: AppLang;
  animationKey: string;
}

export function HallDistributionChart({
  slices,
  totalRevenueMillimes,
  lang,
  animationKey,
}: HallDistributionChartProps) {
  const { t } = useTranslation('dashboard');
  const reducedMotion = usePrefersReducedMotion();
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const activeSlice = activeIndex !== null ? slices[activeIndex] ?? null : null;

  useEffect(() => {
    setActiveIndex(null);
  }, [animationKey]);

  return (
    <article
      className="dashboard-animate-in lg:col-span-4 bg-surface border border-border-default rounded-md p-lg shadow-[0_1px_2px_rgba(12,10,9,0.04)] flex flex-col justify-between gap-md min-w-0"
      style={{ animationDelay: '190ms' }}
    >
      <header>
        <h2 className="text-base font-semibold text-text-primary">
          {t('charts.hallsTitle')}
        </h2>
        <p className="text-xs text-text-muted">{t('charts.hallsSubtitle')}</p>
      </header>

      {slices.length === 0 ? (
        <div className="flex-1 min-h-[220px] flex items-center justify-center rounded-sm bg-canvas border border-dashed border-border-subtle">
          <p className="text-xs text-text-muted text-center px-md">
            {t('charts.noData')}
          </p>
        </div>
      ) : (
        <>
          <div
            className="relative w-full h-[196px]"
            dir="ltr"
            role="img"
            aria-label={t('charts.hallsTitle')}
          >
            <ResponsiveContainer width="100%" height="100%">
              <PieChart key={animationKey}>
                <Pie
                  data={slices}
                  dataKey="revenueMillimes"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={58}
                  outerRadius={82}
                  paddingAngle={slices.length > 1 ? 3 : 0}
                  cornerRadius={5}
                  stroke="var(--color-surface)"
                  strokeWidth={2}
                  isAnimationActive={!reducedMotion}
                  animationBegin={100}
                  animationDuration={750}
                  animationEasing="ease-out"
                  onMouseEnter={(_, idx) => setActiveIndex(idx)}
                  onMouseLeave={() => setActiveIndex(null)}
                >
                  {slices.map((entry, idx) => {
                    const dimmed = activeIndex !== null && activeIndex !== idx;
                    return (
                      <Cell
                        key={entry.id}
                        fill={entry.color}
                        opacity={dimmed ? 0.35 : 1}
                        style={{
                          transition: 'opacity 200ms cubic-bezier(0.22, 1, 0.36, 1)',
                          cursor: 'pointer',
                          outline: 'none',
                        }}
                      />
                    );
                  })}
                </Pie>
                <Tooltip content={<DonutTooltip lang={lang} />} />
              </PieChart>
            </ResponsiveContainer>

            {/* Interactive Center Readout */}
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-6">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-text-muted truncate max-w-[104px] transition-opacity duration-200">
                {activeSlice ? activeSlice.name : t('charts.totalLabel')}
              </span>
              <MoneyAmount
                millimes={activeSlice ? activeSlice.revenueMillimes : totalRevenueMillimes}
                compact
                className="text-sm font-bold text-text-primary mt-0.5"
              />
              {activeSlice && (
                <span className="text-[11px] font-mono font-semibold text-accent-gold mt-0.5">
                  {activeSlice.percentage}%
                </span>
              )}
            </div>
          </div>

          {/* Interactive Legend with Proportional Bars */}
          <ul className="flex flex-col gap-2.5 border-t border-border-subtle pt-md">
            {slices.map((s, idx) => {
              const isHighlighted = activeIndex === idx;
              const isDimmed = activeIndex !== null && activeIndex !== idx;
              return (
                <li
                  key={s.id}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onMouseLeave={() => setActiveIndex(null)}
                  className={[
                    'flex flex-col gap-1 rounded-sm px-1.5 py-1 -mx-1.5 cursor-default',
                    'transition-all duration-200 ease-out motion-reduce:transition-none',
                    isHighlighted ? 'bg-canvas' : '',
                    isDimmed ? 'opacity-50' : 'opacity-100',
                  ].join(' ')}
                >
                  <div className="flex items-center justify-between gap-sm text-xs">
                    <span className="flex items-center gap-sm min-w-0">
                      <span
                        aria-hidden="true"
                        className="w-2.5 h-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: s.color }}
                      />
                      <span className="text-text-secondary font-medium truncate">{s.name}</span>
                    </span>
                    <span className="flex items-center gap-xs shrink-0 font-mono text-text-primary tabular-nums">
                      <span className="text-text-muted">{s.percentage}%</span>
                      <span className="text-border-default">·</span>
                      <MoneyAmount millimes={s.revenueMillimes} compact className="text-xs font-semibold" />
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full rounded-full transition-transform duration-700 ease-out motion-reduce:transition-none"
                      style={{
                        backgroundColor: s.color,
                        transformOrigin: lang === 'ar' ? 'right center' : 'left center',
                        transform: `scaleX(${Math.max(0.02, s.percentage / 100)})`,
                      }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </article>
  );
}
