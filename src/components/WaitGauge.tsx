import {
  formatDaysDuration,
  getDictionary,
  interpolate,
  type Locale,
} from '@/src/lib/i18n';
import type { ComputedStats } from '@/src/lib/types';

interface WaitGaugeProps {
  stats: ComputedStats;
  locale: Locale;
}

export function WaitGauge({ stats, locale }: WaitGaugeProps) {
  const t = getDictionary(locale);
  const {
    minGapDays,
    medianGapDays,
    longestGapDays,
    daysSinceLast,
    exactDaysSinceLast,
    currentWaitPercentile,
    gaps,
    resetLandedTodayUtc,
  } = stats;

  const scaleMax = Math.max(longestGapDays, exactDaysSinceLast, 1);
  const toPercent = (days: number) => Math.min(100, Math.max(0, (days / scaleMax) * 100));

  const medianPct = toPercent(medianGapDays);
  const currentPct = toPercent(exactDaysSinceLast);

  const summaryText =
    resetLandedTodayUtc || daysSinceLast === 0
      ? t.waitGauge.summaryZero
      : interpolate(t.waitGauge.summary, {
          days: formatDaysDuration(daysSinceLast, locale),
          pct: currentWaitPercentile,
        });

  return (
    <div
      data-testid="wait-gauge"
      className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/75 p-5 sm:p-6 space-y-5"
    >
      <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
        <div className="space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-500 dark:text-zinc-400">
            {t.waitGauge.eyebrow}
          </p>
          <p className="text-[15px] sm:text-base font-medium text-zinc-900 dark:text-zinc-100 tabular-nums">
            {summaryText}
          </p>
        </div>
        <span className="font-mono text-xs tabular-nums text-zinc-500 dark:text-zinc-400">
          {interpolate(t.waitGauge.daysShort, { n: minGapDays.toFixed(1) })} →{' '}
          {interpolate(t.waitGauge.daysShort, { n: medianGapDays.toFixed(1) })} →{' '}
          {interpolate(t.waitGauge.daysShort, { n: Math.round(longestGapDays) })}
        </span>
      </div>

      {/* Horizontal distribution gauge */}
      <div className="pt-6 pb-7">
        <div className="relative h-3 w-full rounded-full bg-zinc-100 dark:bg-zinc-800/90 border border-zinc-200/80 dark:border-zinc-700/60">
          {/* Current wait fill */}
          <div
            className="absolute inset-y-0 left-0 rounded-full gemini-gradient-bg opacity-85"
            style={{ width: `${Math.max(currentPct, 1.2)}%` }}
          />

          {/* Historical gap distribution ticks */}
          {gaps.map((g, idx) => (
            <span
              key={`${g.toEvent.id}-${idx}`}
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 -translate-y-1/2 h-2.5 w-px bg-zinc-400/50 dark:bg-zinc-500/45"
              style={{ left: `${toPercent(g.days)}%` }}
            />
          ))}

          {/* Median tick on track */}
          <div
            className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 flex flex-col items-center"
            style={{ left: `${medianPct}%` }}
          >
            <span className="h-5 w-0.5 rounded-full bg-zinc-500 dark:bg-zinc-400" />
          </div>

          {/* Current wait marker */}
          <div
            className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 flex flex-col items-center z-10"
            style={{ left: `${currentPct}%` }}
          >
            <span className="absolute -top-7 whitespace-nowrap rounded-md border border-blue-500/40 dark:border-violet-400/40 bg-zinc-950 dark:bg-zinc-50 px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-zinc-50 dark:text-zinc-950 shadow-xs">
              {t.waitGauge.nowMarker} · {interpolate(t.waitGauge.daysShort, { n: daysSinceLast })}
            </span>
            <span className="h-5 w-2.5 rounded-full gemini-gradient-bg ring-2 ring-white dark:ring-zinc-950 shadow-xs" />
          </div>
        </div>

        {/* Shared baseline for Min, Median, and Max labels */}
        <div className="relative mt-3 h-4 font-mono text-[11px] tabular-nums text-zinc-500 dark:text-zinc-400">
          <span className="absolute left-0 top-0">
            {t.waitGauge.minLabel} {interpolate(t.waitGauge.daysShort, { n: minGapDays.toFixed(1) })}
          </span>
          <span
            className="absolute top-0 -translate-x-1/2 text-zinc-600 dark:text-zinc-300 whitespace-nowrap"
            style={{ left: `${Math.min(82, Math.max(22, medianPct))}%` }}
          >
            {t.waitGauge.medianLabel} {interpolate(t.waitGauge.daysShort, { n: medianGapDays.toFixed(1) })}
          </span>
          <span className="absolute right-0 top-0">
            {t.waitGauge.maxLabel} {interpolate(t.waitGauge.daysShort, { n: Math.round(longestGapDays) })}
          </span>
        </div>
      </div>

      <p className="text-xs text-zinc-500 dark:text-zinc-400">
        {t.waitGauge.caption}
      </p>
    </div>
  );
}
