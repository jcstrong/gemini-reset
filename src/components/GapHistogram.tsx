import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  formatShortUtcDate,
  getDictionary,
  interpolate,
  type Locale,
} from '@/src/lib/i18n';
import type { GapRecord, HistogramBucket } from '@/src/lib/types';

interface GapHistogramProps {
  buckets: HistogramBucket[];
  topWaits: GapRecord[];
  locale: Locale;
  theme: 'dark' | 'light';
}

export function GapHistogram({
  buckets,
  topWaits,
  locale,
  theme,
}: GapHistogramProps) {
  const t = getDictionary(locale);
  const isDark = theme === 'dark';
  const gridColor = isDark ? '#27272a' : '#e4e4e7';
  const axisColor = isDark ? '#a1a1aa' : '#71717a';

  const maxWaitDays = Math.max(...topWaits.map((w) => w.days), 1);

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-500 dark:text-zinc-400">
          {t.gaps.eyebrow}
        </p>
        <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
          {t.gaps.title}
        </h2>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Left: Histogram */}
        <div
          data-testid="gap-histogram"
          className="lg:col-span-7 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/75 p-5 sm:p-6 flex flex-col justify-between space-y-4"
        >
          <div className="space-y-1">
            <h3 className="text-base font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
              {t.gaps.histogramTitle}
            </h3>
            <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400">
              {t.gaps.histogramSubtitle}
            </p>
          </div>

          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={buckets.map((b) => ({
                  ...b,
                  axisLabel: `${b.label} ${t.gaps.daysLabel}`,
                }))}
                margin={{ top: 8, right: 8, left: -20, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="gapHistGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#7c3aed" />
                    <stop offset="100%" stopColor="#3b82f6" />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke={gridColor} strokeDasharray="3 3" />
                <XAxis
                  dataKey="axisLabel"
                  tick={{ fill: axisColor, fontSize: 11, fontFamily: 'var(--font-mono)' }}
                  tickLine={false}
                  axisLine={{ stroke: gridColor }}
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
                    const item = payload[0].payload as HistogramBucket & { axisLabel: string };
                    return (
                      <div className="rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-zinc-900 px-3 py-2 shadow-md text-xs space-y-1">
                        <p className="font-mono font-semibold text-zinc-900 dark:text-zinc-100">
                          {item.axisLabel}
                        </p>
                        <p className="font-mono tabular-nums text-zinc-600 dark:text-zinc-400">
                          {t.gaps.gapsCount}:{' '}
                          <span className="font-semibold text-blue-600 dark:text-blue-400">
                            {item.count}
                          </span>
                        </p>
                      </div>
                    );
                  }}
                />
                <Bar
                  dataKey="count"
                  fill="url(#gapHistGrad)"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={48}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Right: Top 5 longest waits */}
        <div
          data-testid="top-waits"
          className="lg:col-span-5 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/75 p-5 sm:p-6 flex flex-col space-y-4"
        >
          <div className="space-y-1">
            <h3 className="text-base font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
              {t.gaps.topWaitsTitle}
            </h3>
            <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400">
              {t.gaps.topWaitsSubtitle}
            </p>
          </div>

          <ol className="divide-y divide-zinc-200/80 dark:divide-zinc-800/80 flex-1 flex flex-col justify-between">
            {topWaits.map((gap, index) => {
              const barPct = Math.max(8, Math.round((gap.days / maxWaitDays) * 100));
              const displayDays =
                gap.days >= 10 ? Math.round(gap.days) : Number(gap.days.toFixed(1));
              return (
                <li
                  key={`${gap.fromEvent.id}-${gap.toEvent.id}`}
                  className="py-3 first:pt-1 last:pb-0 space-y-1.5"
                >
                  <div className="flex items-baseline justify-between gap-3">
                    <div className="flex items-baseline gap-2.5 min-w-0">
                      <span className="font-mono text-xs tabular-nums text-zinc-400 dark:text-zinc-500 w-4 shrink-0">
                        {index + 1}.
                      </span>
                      <span className="font-mono text-xs tabular-nums text-zinc-700 dark:text-zinc-300 truncate">
                        {formatShortUtcDate(gap.fromDate, locale)} →{' '}
                        {formatShortUtcDate(gap.toDate, locale)}
                      </span>
                    </div>
                    <span className="font-mono text-xs sm:text-sm font-semibold tabular-nums text-zinc-950 dark:text-zinc-50 whitespace-nowrap shrink-0">
                      {interpolate(t.gaps.daysFull, { n: displayDays })}
                    </span>
                  </div>
                  <div className="pl-6">
                    <div className="h-1 w-full rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                      <div
                        className={
                          index === 0
                            ? 'h-full rounded-full gemini-gradient-bg'
                            : 'h-full rounded-full bg-zinc-400/70 dark:bg-zinc-600'
                        }
                        style={{ width: `${barPct}%` }}
                      />
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </div>
  );
}
