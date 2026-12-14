import { getDictionary, type Locale } from '@/src/lib/i18n';
import type { ComputedStats } from '@/src/lib/types';

interface StatTilesProps {
  stats: ComputedStats;
  locale: Locale;
}

export function StatTiles({ stats, locale }: StatTilesProps) {
  const t = getDictionary(locale);

  const tiles = [
    {
      id: 'days-since-last',
      label: t.stats.daysSinceLast,
      value: `${stats.daysSinceLast}`,
      unit: t.stats.daysUnit,
      primary: true,
    },
    {
      id: 'all-time-resets',
      label: t.stats.allTimeResets,
      value: `${stats.totalResets}`,
      unit: '',
    },
    {
      id: 'resets-per-month',
      label: t.stats.resetsPerMonth,
      value: stats.pacePerMonth.toFixed(1),
      unit: t.stats.perMonthUnit,
    },
    {
      id: 'avg-gap',
      label: t.stats.avgGap,
      value: stats.meanGapDays.toFixed(1),
      unit: t.stats.daysUnit,
    },
    {
      id: 'median-gap',
      label: t.stats.medianGap,
      value: stats.medianGapDays.toFixed(1),
      unit: t.stats.daysUnit,
    },
    {
      id: 'longest-wait',
      label: t.stats.longestWait,
      value: `${Math.round(stats.longestGapDays)}`,
      unit: t.stats.daysUnit,
    },
    {
      id: 'limit-changes',
      label: t.stats.limitChanges,
      value: `${stats.limitChanges}`,
      unit: '',
      muted: true,
    },
  ];

  return (
    <div
      data-testid="stat-tiles"
      className="grid grid-cols-2 sm:grid-cols-4 gap-3"
    >
      {tiles.map((tile) => (
        <div
          key={tile.id}
          className={
            tile.primary
              ? 'col-span-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/75 px-5 py-4 flex flex-col justify-between'
              : 'rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/75 px-4 py-4 flex flex-col justify-between'
          }
        >
          <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
            {tile.label}
          </span>
          <div className="mt-2 flex items-baseline gap-1 font-mono tabular-nums">
            <span
              className={
                tile.primary
                  ? 'text-3xl sm:text-4xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50'
                  : tile.muted
                  ? 'text-2xl sm:text-[1.65rem] font-semibold tracking-tight text-zinc-600 dark:text-zinc-400'
                  : 'text-2xl sm:text-[1.65rem] font-semibold tracking-tight text-zinc-950 dark:text-zinc-50'
              }
            >
              {tile.value}
            </span>
            {tile.unit && (
              <span className="text-sm font-medium text-zinc-500 dark:text-zinc-400">
                {tile.unit}
              </span>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
