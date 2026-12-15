import { useMemo, useState } from 'react';
import { formatMonthDay, formatShortDate, getDictionary, type Locale } from '@/src/lib/i18n';
import type { DecoratedResetEvent } from '@/src/lib/moons';
import { buildWaitTimeline } from '@/src/lib/stats';
import type { ComputedStats, WaitTimelinePoint } from '@/src/lib/types';

interface WaitTimelineChartProps {
  stats: ComputedStats;
  locale: Locale;
  moonById?: Map<string, DecoratedResetEvent>;
  onSelect?: (item: DecoratedResetEvent) => void;
}

function formatGapNumber(days: number): number {
  return Number(days.toFixed(1));
}

function computeYAxisMax(maxDays: number): number {
  const safeMax = Math.max(1, maxDays);
  if (safeMax <= 10) return Math.ceil(safeMax / 2) * 2;
  if (safeMax <= 30) return Math.ceil(safeMax / 5) * 5;
  return Math.ceil(safeMax / 10) * 10;
}

export function WaitTimelineChart({
  stats,
  locale,
  moonById,
  onSelect,
}: WaitTimelineChartProps) {
  const t = getDictionary(locale);
  const [activeId, setActiveId] = useState<string | null>(null);

  const points = useMemo(() => buildWaitTimeline(stats), [stats]);

  if (points.length === 0) return null;

  const hasOngoing = points.some((p) => p.isOngoing);
  const hasDrought = points.some((p) => p.isDrought && !p.isOngoing);

  const maxDays = Math.max(1, stats.meanGapDays, ...points.map((p) => p.days));
  const yAxisMax = computeYAxisMax(maxDays);
  const midTick = Number((yAxisMax / 2).toFixed(1));
  const meanPct = Math.min(100, Math.max(0, (stats.meanGapDays / yAxisMax) * 100));

  const activePoint: WaitTimelinePoint | null =
    activeId !== null ? (points.find((p) => p.id === activeId) ?? null) : null;
  const activeDecorated =
    activePoint?.toEvent && moonById ? (moonById.get(activePoint.toEvent.id) ?? null) : null;

  const minTrackWidth = Math.max(540, points.length * 36);

  return (
    <div>
      {/* Heading & Legend */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h3 className="font-display text-base font-bold">{t.log.timelineHeading}</h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-sky-200/65">
            {t.log.timelineCaption(stats.gaps.length, hasOngoing)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[11px] font-medium text-slate-500 dark:text-sky-200/70">
          {stats.meanGapDays > 0 && (
            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="inline-block w-3.5 border-t border-dashed border-sky-600/80 dark:border-sky-300/80"
              />
              <span>{t.log.timelineAvgLabel(stats.meanGapDays)}</span>
            </span>
          )}
          {hasDrought && (
            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="inline-block h-2.5 w-2.5 rounded-[3px] bg-gradient-to-t from-amber-500 to-yellow-300"
              />
              <span>{t.log.timelineDroughtLegend}</span>
            </span>
          )}
          {hasOngoing && (
            <span className="inline-flex items-center gap-1.5">
              <span
                aria-hidden="true"
                className="inline-block h-2.5 w-2.5 rounded-[3px] border border-dashed border-sky-500 bg-sky-400/20 dark:border-cyan-300 dark:bg-cyan-300/20"
              />
              <span>{t.log.timelineOngoingLegend}</span>
            </span>
          )}
        </div>
      </div>

      {/* Inset Chart Panel */}
      <div className="mt-3.5 rounded-2xl bg-white/55 px-3 pt-2 pb-3 sm:px-4 dark:bg-white/[0.03]">
        <div className="flex items-stretch gap-2">
          {/* Pinned Y-Axis */}
          <div
            aria-hidden="true"
            className="flex w-8 shrink-0 flex-col select-none text-right font-mono text-[10px] font-semibold text-slate-400 dark:text-sky-200/50"
          >
            <div className="mt-5 relative h-40">
              <span className="absolute right-0 top-0 -translate-y-1/2">
                {t.log.bucketDays(String(yAxisMax))}
              </span>
              <span className="absolute right-0 top-1/2 -translate-y-1/2">
                {t.log.bucketDays(String(midTick))}
              </span>
              <span className="absolute right-0 bottom-0 translate-y-1/2">0</span>
            </div>
            <div className="mt-1.5 h-5" />
          </div>

          {/* Scrollable Plot Area + X-Axis */}
          <div
            className="flex-1 overflow-x-auto pb-1"
            onMouseLeave={() => setActiveId(null)}
          >
            <div style={{ minWidth: `${minTrackWidth}px` }}>
              <div className="pt-5">
                <div className="relative h-40 border-b border-slate-900/12 dark:border-white/12">
                  {/* Horizontal Gridlines */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 border-t border-slate-900/6 dark:border-white/6"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-1/2 border-t border-slate-900/6 dark:border-white/6"
                  />

                  {/* Mean Reference Line */}
                  {stats.meanGapDays > 0 && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 z-10 border-t border-dashed border-sky-600/55 dark:border-sky-300/55"
                      style={{ bottom: `${meanPct}%` }}
                    />
                  )}

                  {/* Chronological Bars */}
                  <div className="relative z-20 flex h-full items-end gap-1 sm:gap-1.5">
                    {points.map((point) => {
                      const displayDays = formatGapNumber(point.days);
                      const heightPct = Math.min(100, Math.max(0, (point.days / yAxisMax) * 100));
                      const isActive = activeId === point.id;
                      const isDimmed = activeId !== null && !isActive;
                      const decorated =
                        point.toEvent && moonById ? moonById.get(point.toEvent.id) : undefined;
                      const canOpenModal = Boolean(!point.isOngoing && decorated && onSelect);

                      const dateSummary = point.isOngoing
                        ? `${formatShortDate(point.fromDate, locale)} → ${t.log.timelineToday}`
                        : `${formatShortDate(point.fromDate, locale)} → ${formatShortDate(point.toDate, locale)}`;
                      const durationSummary = point.isOngoing
                        ? t.log.timelineOngoingDuration(displayDays)
                        : t.log.timelineWaitDuration(displayDays);

                      const barClass = point.isOngoing
                        ? 'border border-b-0 border-dashed border-sky-500/85 bg-sky-400/20 dark:border-cyan-300/80 dark:bg-cyan-300/18'
                        : point.isDrought
                          ? 'bg-gradient-to-t from-amber-500 to-yellow-300 shadow-sm'
                          : 'bg-gradient-to-t from-sky-500/80 to-cyan-300/90 dark:from-sky-400/75 dark:to-cyan-300/85';

                      const valueLabelClass = point.isOngoing
                        ? 'text-sky-600 dark:text-cyan-300'
                        : point.isDrought
                          ? 'text-amber-700 dark:text-amber-300'
                          : 'text-slate-600 dark:text-sky-200/75';

                      const barContent = (
                        <div className="relative flex h-full w-full items-end justify-center">
                          <div
                            className={`relative w-full max-w-[26px] rounded-t-md transition-all duration-150 ${barClass} ${
                              isActive
                                ? 'brightness-110 ring-2 ring-slate-900/20 dark:ring-white/35'
                                : isDimmed
                                  ? 'opacity-50'
                                  : 'opacity-95'
                            }`}
                            style={{
                              height: `${heightPct}%`,
                              minHeight: '5px',
                            }}
                          >
                            <span
                              className={`pointer-events-none absolute -top-4 left-1/2 -translate-x-1/2 whitespace-nowrap font-mono text-[10px] leading-none transition-opacity ${
                                isActive ? 'font-bold opacity-100' : 'font-semibold'
                              } ${isDimmed ? 'opacity-45' : ''} ${valueLabelClass}`}
                            >
                              {displayDays}
                            </span>
                          </div>
                        </div>
                      );

                      if (canOpenModal && decorated && onSelect) {
                        return (
                          <button
                            key={point.id}
                            type="button"
                            aria-label={`${dateSummary}, ${durationSummary}`}
                            onMouseEnter={() => setActiveId(point.id)}
                            onFocus={() => setActiveId(point.id)}
                            onBlur={() => setActiveId((curr) => (curr === point.id ? null : curr))}
                            onClick={() => onSelect(decorated)}
                            className="group flex h-full flex-1 cursor-pointer items-end justify-center rounded-t-md focus:outline-none"
                          >
                            {barContent}
                          </button>
                        );
                      }

                      return (
                        <div
                          key={point.id}
                          tabIndex={0}
                          role="img"
                          aria-label={`${dateSummary}, ${durationSummary}`}
                          onMouseEnter={() => setActiveId(point.id)}
                          onFocus={() => setActiveId(point.id)}
                          onBlur={() => setActiveId((curr) => (curr === point.id ? null : curr))}
                          className="flex h-full flex-1 items-end justify-center rounded-t-md focus:outline-none"
                        >
                          {barContent}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* X-Axis Dates */}
                <div className="mt-1.5 flex h-5 items-center gap-1 sm:gap-1.5">
                  {points.map((point) => {
                    const isActive = activeId === point.id;
                    const axisLabel = point.isOngoing
                      ? t.log.timelineOngoingAxis
                      : formatMonthDay(point.toDate);

                    return (
                      <span
                        key={point.id}
                        className={`flex-1 truncate text-center font-mono text-[10px] leading-tight transition-colors ${
                          point.isOngoing
                            ? 'font-bold text-sky-600 dark:text-cyan-300'
                            : isActive
                              ? 'font-bold text-slate-900 dark:text-white'
                              : 'font-medium text-slate-500 dark:text-sky-200/60'
                        }`}
                      >
                        {axisLabel}
                      </span>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Interactive Detail Bar (zero layout jump) */}
        <div className="mt-2.5 flex min-h-[24px] flex-wrap items-center justify-between gap-2 border-t border-slate-900/8 pt-2.5 text-xs dark:border-white/8">
          {activePoint ? (
            <>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                {activePoint.isOngoing ? (
                  <>
                    <span
                      aria-hidden="true"
                      className="inline-block h-2.5 w-2.5 rounded-full border border-dashed border-sky-500 bg-sky-400/30 dark:border-cyan-300 dark:bg-cyan-300/25"
                    />
                    <span className="font-display font-bold text-sky-700 dark:text-cyan-200">
                      {t.log.timelineOngoingTitle}
                    </span>
                  </>
                ) : activeDecorated?.moon && activeDecorated.resetNumber !== null ? (
                  <>
                    <span
                      aria-hidden="true"
                      className="inline-block h-2.5 w-2.5 rounded-full shadow-xs"
                      style={{ backgroundColor: activeDecorated.moon.baseHex }}
                    />
                    <span className="font-display font-bold text-slate-800 dark:text-sky-50">
                      {t.collection.moonNumber(activeDecorated.resetNumber)}{' '}
                      {t.moons[activeDecorated.moon.id].name}
                    </span>
                  </>
                ) : null}

                <span className="text-slate-500 dark:text-sky-200/70">
                  {formatShortDate(activePoint.fromDate, locale)} →{' '}
                  {activePoint.isOngoing
                    ? t.log.timelineToday
                    : formatShortDate(activePoint.toDate, locale)}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <span
                  className={`rounded-full px-2 py-0.5 font-mono text-[11px] font-bold ${
                    activePoint.isOngoing
                      ? 'bg-sky-500/12 text-sky-700 dark:bg-cyan-400/15 dark:text-cyan-200'
                      : activePoint.isDrought
                        ? 'bg-amber-500/15 text-amber-700 dark:bg-amber-400/20 dark:text-amber-200'
                        : 'bg-slate-900/6 text-slate-700 dark:bg-white/10 dark:text-sky-100'
                  }`}
                >
                  {activePoint.isOngoing
                    ? t.log.timelineOngoingDuration(formatGapNumber(activePoint.days))
                    : t.log.timelineWaitDuration(formatGapNumber(activePoint.days))}
                </span>
                {!activePoint.isOngoing && activeDecorated && onSelect && (
                  <span className="hidden text-[11px] text-slate-400 sm:inline dark:text-sky-200/50">
                    {t.log.timelineClickDetail}
                  </span>
                )}
              </div>
            </>
          ) : (
            <p className="text-[11px] text-slate-500 dark:text-sky-200/55">{t.log.timelineHint}</p>
          )}
        </div>
      </div>
    </div>
  );
}
