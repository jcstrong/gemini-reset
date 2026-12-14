import { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatMonthAxis, formatMonthHeading, getDictionary, type Locale } from '@/src/lib/i18n';
import type { MonthlyCount } from '@/src/lib/types';

interface MonthlyChartProps {
  months: MonthlyCount[];
  locale: Locale;
  theme: 'dark' | 'light';
}

interface ChartDatum {
  monthKey: string;
  axisLabel: string;
  fullLabel: string;
  full: number;
  partialBanked: number;
  limitChanges: number;
}

export function MonthlyChart({ months, locale, theme }: MonthlyChartProps) {
  const t = getDictionary(locale);

  const data: ChartDatum[] = useMemo(
    () =>
      months.map((m) => ({
        monthKey: m.monthKey,
        axisLabel: formatMonthAxis(m.year, m.month, locale),
        fullLabel: formatMonthHeading(m.year, m.month, locale),
        full: m.full,
        partialBanked: m.partial + m.banked,
        limitChanges: m.limitChanges,
      })),
    [months, locale]
  );

  const isDark = theme === 'dark';
  const gridColor = isDark ? '#27272a' : '#e4e4e7';
  const axisColor = isDark ? '#a1a1aa' : '#71717a';
  const limitBarColor = isDark ? '#52525b' : '#a1a1aa';

  return (
    <div
      data-testid="monthly-chart"
      className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/75 p-5 sm:p-6 space-y-4"
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h3 className="text-base sm:text-lg font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
            {t.timeline.monthlyTitle}
          </h3>
          <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400">
            {t.timeline.monthlySubtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-zinc-600 dark:text-zinc-400 shrink-0">
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <span className="h-2.5 w-2.5 rounded-xs gemini-gradient-bg" aria-hidden="true" />
            {t.timeline.axisFull}
          </span>
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <span className="h-2.5 w-2.5 rounded-xs bg-sky-400" aria-hidden="true" />
            {t.timeline.axisPartial}
          </span>
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <span className="h-2.5 w-1.5 rounded-xs bg-zinc-400 dark:bg-zinc-600" aria-hidden="true" />
            {t.timeline.axisLimitChanges}
          </span>
        </div>
      </div>

      <div className="h-64 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }} barGap={3}>
            <defs>
              <linearGradient id="geminiBarGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#6366f1" />
                <stop offset="100%" stopColor="#3b82f6" />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke={gridColor} strokeDasharray="3 3" />
            <XAxis
              dataKey="axisLabel"
              tick={{ fill: axisColor, fontSize: 11, fontFamily: 'var(--font-mono)' }}
              tickLine={false}
              axisLine={{ stroke: gridColor }}
              interval="preserveStartEnd"
              minTickGap={22}
            />
            <YAxis
              allowDecimals={false}
              tick={{ fill: axisColor, fontSize: 11, fontFamily: 'var(--font-mono)' }}
              tickLine={false}
              axisLine={false}
            />
            <Tooltip
              cursor={{ fill: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)' }}
              content={({ active, payload }) => {
                if (!active || !payload || payload.length === 0) return null;
                const row = payload[0].payload as ChartDatum;
                return (
                  <div className="rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2.5 shadow-md text-xs space-y-1.5">
                    <p className="font-semibold text-zinc-900 dark:text-zinc-100">
                      {row.fullLabel}
                    </p>
                    <div className="space-y-1 font-mono tabular-nums">
                      <div className="flex items-center justify-between gap-4">
                        <span className="text-zinc-600 dark:text-zinc-400">{t.timeline.axisFull}</span>
                        <span className="font-medium text-blue-600 dark:text-blue-400">{row.full}</span>
                      </div>
                      {row.partialBanked > 0 && (
                        <div className="flex items-center justify-between gap-4">
                          <span className="text-zinc-600 dark:text-zinc-400">{t.timeline.axisPartial}</span>
                          <span className="font-medium text-sky-500">{row.partialBanked}</span>
                        </div>
                      )}
                      <div className="flex items-center justify-between gap-4">
                        <span className="text-zinc-600 dark:text-zinc-400">{t.timeline.axisLimitChanges}</span>
                        <span className="font-medium text-zinc-500 dark:text-zinc-400">{row.limitChanges}</span>
                      </div>
                    </div>
                  </div>
                );
              }}
            />
            <Bar
              dataKey="full"
              stackId="resets"
              fill="url(#geminiBarGrad)"
              radius={[3, 3, 0, 0]}
              barSize={20}
              maxBarSize={22}
              name={t.timeline.axisFull}
            />
            <Bar
              dataKey="partialBanked"
              stackId="resets"
              fill="#38bdf8"
              radius={[3, 3, 0, 0]}
              barSize={20}
              maxBarSize={22}
              name={t.timeline.axisPartial}
            />
            <Bar
              dataKey="limitChanges"
              fill={limitBarColor}
              fillOpacity={0.75}
              radius={[2, 2, 0, 0]}
              barSize={5}
              maxBarSize={6}
              name={t.timeline.axisLimitChanges}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
