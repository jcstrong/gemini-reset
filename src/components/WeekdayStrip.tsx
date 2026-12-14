import { getDictionary, interpolate, type Locale } from '@/src/lib/i18n';
import type { WeekdayShare } from '@/src/lib/types';

interface WeekdayStripProps {
  shares: WeekdayShare[];
  locale: Locale;
}

export function WeekdayStrip({ shares, locale }: WeekdayStripProps) {
  const t = getDictionary(locale);

  const maxCount = Math.max(...shares.map((s) => s.count), 1);
  const topDays = shares.filter((s) => s.count === maxCount && s.count > 0);
  const topDayNames = topDays
    .map((d) => t.weekdaysPlural[d.dayIndex])
    .join(locale === 'zh' ? '、' : ' & ');
  const topPct = topDays[0]?.sharePct ?? 0;

  return (
    <div
      data-testid="weekday-strip"
      className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/75 p-5 sm:p-6 space-y-5"
    >
      <div className="space-y-1">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-500 dark:text-zinc-400">
          {t.weekday.eyebrow}
        </p>
        <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
          {t.weekday.title}
        </h2>
        {topDays.length > 0 && (
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            {interpolate(t.weekday.takeaway, { days: topDayNames, pct: topPct })}
          </p>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
        {shares.map((cell) => {
          const intensity = cell.count / maxCount; // 0 .. 1
          const heatBg =
            cell.count === 0
              ? 'bg-zinc-100/70 dark:bg-zinc-900/60'
              : intensity >= 0.8
              ? 'bg-blue-500/18 dark:bg-blue-500/22'
              : intensity >= 0.45
              ? 'bg-blue-500/11 dark:bg-blue-500/14'
              : 'bg-blue-500/6 dark:bg-blue-500/8';

          return (
            <div
              key={cell.dayIndex}
              data-today={cell.isToday ? 'true' : undefined}
              className={
                cell.isToday
                  ? `relative rounded-lg border border-blue-500/60 dark:border-violet-400/60 ${heatBg} p-3.5 flex flex-col justify-between min-h-[104px]`
                  : `relative rounded-lg border border-zinc-200/90 dark:border-zinc-800 ${heatBg} p-3.5 flex flex-col justify-between min-h-[104px]`
              }
            >
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
                  {t.weekdaysShort[cell.dayIndex]}
                </span>
                {cell.isToday && (
                  <span className="font-mono text-[10px] font-semibold text-blue-600 dark:text-violet-300 whitespace-nowrap">
                    {t.weekday.todayTag}
                  </span>
                )}
              </div>

              <div className="mt-3 space-y-1">
                <p className="font-mono tabular-nums text-2xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
                  {cell.sharePct}%
                </p>
                <p className="font-mono tabular-nums text-[11px] text-zinc-500 dark:text-zinc-400">
                  {cell.count === 1
                    ? t.weekday.resetSingle
                    : interpolate(t.weekday.resetsCount, { n: cell.count })}
                </p>
              </div>

              {/* Heat intensity bar at bottom */}
              <div className="mt-2.5 h-1 w-full rounded-full bg-zinc-200/80 dark:bg-zinc-800 overflow-hidden">
                <div
                  className="h-full rounded-full gemini-gradient-bg"
                  style={{ width: `${Math.round(intensity * 100)}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>

      <p className="text-xs text-zinc-500 dark:text-zinc-400">
        {t.weekday.caption}
      </p>
    </div>
  );
}
