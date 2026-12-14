import { useMemo, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import {
  formatMonthAxis,
  formatShortUtcDate,
  formatUtcTimestamp,
  getDictionary,
  type Locale,
} from '@/src/lib/i18n';
import { isLimitChangeEvent, isResetEvent, sortEventsAsc } from '@/src/lib/stats';
import type { ResetEvent } from '@/src/lib/types';

interface TimelineProps {
  events: ResetEvent[];
  now: Date;
  locale: Locale;
}

export function Timeline({ events, now, locale }: TimelineProps) {
  const t = getDictionary(locale);
  const [activeId, setActiveId] = useState<string | null>(null);

  const { sorted, startMs, endMs, axisMarkers } = useMemo(() => {
    const asc = sortEventsAsc(events);
    if (asc.length === 0) {
      return { sorted: [], startMs: 0, endMs: 1, axisMarkers: [] };
    }
    const firstMs = new Date(asc[0].announced_at).getTime();
    const latestEventMs = new Date(asc[asc.length - 1].announced_at).getTime();
    const maxMs = Math.max(now.getTime(), latestEventMs);
    // Add slight breathing padding on left/right so edge ticks never clip
    const span = Math.max(maxMs - firstMs, 86_400_000);
    const padLeft = span * 0.015;
    const padRight = span * 0.015;
    const sMs = firstMs - padLeft;
    const eMs = maxMs + padRight;

    // Generate clean quarterly month markers along the span
    const markers: { label: string; pct: number; key: string }[] = [];
    const cursor = new Date(firstMs);
    cursor.setUTCDate(1);
    cursor.setUTCHours(0, 0, 0, 0);
    cursor.setUTCMonth(cursor.getUTCMonth() + 1);

    const totalMonths =
      (new Date(maxMs).getUTCFullYear() - cursor.getUTCFullYear()) * 12 +
      (new Date(maxMs).getUTCMonth() - cursor.getUTCMonth());
    const step = totalMonths > 15 ? 3 : 2;

    while (cursor.getTime() < maxMs - 86_400_000 * 14) {
      const pct = ((cursor.getTime() - sMs) / (eMs - sMs)) * 100;
      if (pct > 6 && pct < 92) {
        markers.push({
          key: cursor.toISOString(),
          label: formatMonthAxis(cursor.getUTCFullYear(), cursor.getUTCMonth(), locale),
          pct,
        });
      }
      cursor.setUTCMonth(cursor.getUTCMonth() + step);
    }

    return { sorted: asc, startMs: sMs, endMs: eMs, axisMarkers: markers };
  }, [events, now, locale]);

  const activeEvent = useMemo(
    () => sorted.find((e) => e.id === activeId) ?? sorted[sorted.length - 1] ?? null,
    [sorted, activeId]
  );

  if (sorted.length === 0) return null;

  const spanMs = Math.max(1, endMs - startMs);
  const toPercent = (iso: string) =>
    Math.min(99, Math.max(1, ((new Date(iso).getTime() - startMs) / spanMs) * 100));

  const todayPct = toPercent(now.toISOString());

  const getKindLabel = (ev: ResetEvent) => {
    if (isLimitChangeEvent(ev)) return t.badges.limitChange;
    if (ev.reset_type === 'partial') return t.badges.partial;
    if (ev.reset_type === 'banked') return t.badges.banked;
    return t.badges.full;
  };

  const excerpt = (text: string) => text.replace(/\s+/g, ' ').trim();

  return (
    <div
      data-testid="history-timeline"
      className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/75 p-5 sm:p-6 space-y-5"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-500 dark:text-zinc-400">
            {t.timeline.eyebrow}
          </p>
          <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
            {t.timeline.title}
          </h2>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            {t.timeline.subtitle}
          </p>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-zinc-600 dark:text-zinc-400 shrink-0">
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <span className="inline-block h-3.5 w-1.5 rounded-full gemini-gradient-bg" aria-hidden="true" />
            {t.timeline.legendFull}
          </span>
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <span className="inline-block h-2.5 w-1.5 rounded-full bg-blue-400/75 dark:bg-blue-400/70" aria-hidden="true" />
            {t.timeline.legendPartialBanked}
          </span>
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <span className="inline-block h-2 w-2 rounded-full border-[1.5px] border-zinc-400 dark:border-zinc-500 bg-transparent" aria-hidden="true" />
            {t.timeline.legendLimitChange}
          </span>
        </div>
      </div>

      {/* Horizontal Timeline Track */}
      <div className="overflow-x-auto pb-1 -mx-1 px-1">
        <div className="min-w-[560px]">
          <div className="relative h-24 w-full flex items-end pb-7">
            {/* Baseline axis */}
            <div
              className="absolute inset-x-0 bottom-7 h-px bg-zinc-200 dark:bg-zinc-800"
              aria-hidden="true"
            />

            {/* Today marker */}
            <div
              className="pointer-events-none absolute bottom-7 flex flex-col items-center -translate-x-1/2"
              style={{ left: `${todayPct}%` }}
            >
              <span className="h-12 w-px border-l border-dashed border-zinc-400/70 dark:border-zinc-600" />
            </div>

            {/* Event ticks */}
            {sorted.map((ev) => {
              const pct = toPercent(ev.announced_at);
              const isSelected = activeEvent?.id === ev.id;
              const isReset = isResetEvent(ev);
              const isFull = isReset && (!ev.reset_type || ev.reset_type === 'full');
              const isPartialOrBanked =
                isReset && (ev.reset_type === 'partial' || ev.reset_type === 'banked');
              const dateStr = formatShortUtcDate(ev.announced_at, locale);

              return (
                <button
                  key={ev.id}
                  type="button"
                  onMouseEnter={() => setActiveId(ev.id)}
                  onFocus={() => setActiveId(ev.id)}
                  onClick={() => setActiveId(ev.id)}
                  aria-label={`${getKindLabel(ev)} · ${dateStr} · ${ev.scope}`}
                  aria-pressed={isSelected}
                  style={{ left: `${pct}%` }}
                  className="group absolute bottom-7 -translate-x-1/2 flex h-16 w-4 items-end justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-sm"
                >
                  {isFull ? (
                    <span
                      className={
                        isSelected
                          ? 'block w-[5px] h-14 rounded-full gemini-gradient-bg ring-2 ring-blue-500/40 transition-transform duration-150 scale-y-105'
                          : 'block w-[4px] h-12 rounded-full gemini-gradient-bg opacity-85 group-hover:opacity-100 group-hover:scale-y-110 transition-transform duration-150 origin-bottom'
                      }
                    />
                  ) : isPartialOrBanked ? (
                    <span
                      className={
                        isSelected
                          ? 'block w-[4px] h-9 rounded-full bg-blue-400 ring-2 ring-blue-500/40'
                          : 'block w-[3.5px] h-8 rounded-full bg-blue-400/80 group-hover:bg-blue-400 transition-colors'
                      }
                    />
                  ) : (
                    <span
                      className={
                        isSelected
                          ? 'mb-0.5 block h-3 w-3 rounded-full border-2 border-zinc-700 dark:border-zinc-200 bg-white dark:bg-zinc-950 ring-2 ring-zinc-400/40'
                          : 'mb-0.5 block h-2.5 w-2.5 rounded-full border-[1.5px] border-zinc-400 dark:border-zinc-500 bg-white dark:bg-zinc-950 group-hover:border-zinc-700 dark:group-hover:border-zinc-300 transition-colors'
                      }
                    />
                  )}
                </button>
              );
            })}

            {/* Axis labels */}
            <span className="absolute left-0 bottom-0 font-mono text-[11px] tabular-nums text-zinc-500 dark:text-zinc-400">
              {formatShortUtcDate(sorted[0].announced_at, locale)}
            </span>

            {axisMarkers.map((marker) => (
              <span
                key={marker.key}
                style={{ left: `${marker.pct}%` }}
                className="absolute bottom-0 -translate-x-1/2 font-mono text-[11px] tabular-nums text-zinc-400 dark:text-zinc-500 whitespace-nowrap"
              >
                {marker.label}
              </span>
            ))}

            <span className="absolute right-0 bottom-0 font-mono text-[11px] tabular-nums font-medium text-zinc-600 dark:text-zinc-300">
              {t.timeline.todayLabel}
            </span>
          </div>
        </div>
      </div>

      {/* Inspect Panel / Persistent Tooltip for hovered, focused, or selected tick */}
      {activeEvent && (
        <div
          role="region"
          aria-live="polite"
          data-testid="timeline-inspector"
          className="border-t border-zinc-200 dark:border-zinc-800 pt-4 flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between"
        >
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
              <span
                className={
                  isResetEvent(activeEvent)
                    ? 'font-semibold text-blue-600 dark:text-blue-400'
                    : 'font-semibold text-zinc-500 dark:text-zinc-400'
                }
              >
                {getKindLabel(activeEvent)}
              </span>
              <span className="text-zinc-300 dark:text-zinc-700" aria-hidden="true">
                ·
              </span>
              <span className="font-mono tabular-nums text-zinc-700 dark:text-zinc-300">
                {formatUtcTimestamp(activeEvent.announced_at, locale)}
              </span>
              <span className="text-zinc-300 dark:text-zinc-700" aria-hidden="true">
                ·
              </span>
              <span className="text-zinc-500 dark:text-zinc-400">
                {activeEvent.scope}
              </span>
              <span className="text-zinc-300 dark:text-zinc-700" aria-hidden="true">
                ·
              </span>
              <span className="font-mono text-zinc-500 dark:text-zinc-400">
                @{activeEvent.source.author}
              </span>
            </div>
            <p className="text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed line-clamp-2">
              {excerpt(activeEvent.text)}
            </p>
          </div>

          <a
            href={activeEvent.source.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline underline-offset-4 whitespace-nowrap shrink-0 mt-1 sm:mt-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-sm"
          >
            <span>{t.timeline.tooltipOpenX}</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
      )}
    </div>
  );
}
