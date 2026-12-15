import { useState } from 'react';
import { ChevronDown, ExternalLink } from 'lucide-react';
import { WaitTimelineChart } from '@/src/components/WaitTimelineChart';
import { formatClock, formatShortDate, getDictionary, type Locale } from '@/src/lib/i18n';
import type { DataSource } from '@/src/lib/liveData';
import type { DecoratedResetEvent } from '@/src/lib/moons';
import type { ComputedStats, ResetsMeta } from '@/src/lib/types';

interface OdysseyLogProps {
  stats: ComputedStats;
  locale: Locale;
  moonById?: Map<string, DecoratedResetEvent>;
  onSelect?: (item: DecoratedResetEvent) => void;
}

export function OdysseyLog({ stats, locale, moonById, onSelect }: OdysseyLogProps) {
  const t = getDictionary(locale);
  const [expanded, setExpanded] = useState(true);

  const todayWeekdayShare = stats.weekdayShares.find((w) => w.isToday) ?? stats.weekdayShares[0];
  const todayWeekdayName = t.log.weekdaysShort[todayWeekdayShare.dayIndex];
  const maxWeekdayPct = Math.max(1, ...stats.weekdayShares.map((w) => w.sharePct));
  const maxBucketCount = Math.max(1, ...stats.histogram.map((b) => b.count));

  return (
    <section id="log" className="mx-auto w-full max-w-5xl px-4 pt-10 pb-5 sm:px-6 sm:pt-14 sm:pb-6">
      <div className="rounded-3xl border p-5 sm:p-7 backdrop-blur-xl odyssey-card bg-white/75 border-white/80 text-slate-900 dark:bg-slate-950/55 dark:border-white/12 dark:text-sky-50">
        {/* Whisper-quiet 4-number strip */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl px-4 py-3 bg-white/65 dark:bg-white/[0.04]">
            <p className="text-xs font-medium text-slate-500 dark:text-sky-200/65">
              {t.log.statResets}
            </p>
            <p className="mt-1 font-display text-2xl font-bold tabular-nums">{stats.totalResets}</p>
          </div>
          <div className="rounded-2xl px-4 py-3 bg-white/65 dark:bg-white/[0.04]">
            <p className="text-xs font-medium text-slate-500 dark:text-sky-200/65">
              {t.log.statAverage}
            </p>
            <p className="mt-1 font-display text-2xl font-bold tabular-nums">
              {t.log.daysShort(stats.meanGapDays)}
            </p>
          </div>
          <div className="rounded-2xl px-4 py-3 bg-white/65 dark:bg-white/[0.04]">
            <p className="text-xs font-medium text-slate-500 dark:text-sky-200/65">
              {t.log.statLongest}
            </p>
            <p className="mt-1 font-display text-2xl font-bold tabular-nums">
              {t.log.daysShort(Math.round(stats.longestGapDays))}
            </p>
          </div>
          <div className="rounded-2xl px-4 py-3 bg-white/65 dark:bg-white/[0.04]">
            <p className="text-xs font-medium text-slate-500 dark:text-sky-200/65">
              {t.log.statTodayOdds(todayWeekdayName)}
            </p>
            <p className="mt-1 font-display text-2xl font-bold tabular-nums">
              {todayWeekdayShare.sharePct}%
            </p>
          </div>
        </div>

        {/* Expand/Collapse trigger */}
        <div className="mt-4 flex justify-center">
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
            className="inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold transition cursor-pointer bg-slate-900/6 text-slate-700 hover:bg-slate-900/12 dark:bg-white/8 dark:text-sky-100 dark:hover:bg-white/14"
          >
            <span>{expanded ? t.log.toggleClose : t.log.toggleOpen}</span>
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform duration-200 ${
                expanded ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
          </button>
        </div>

        {/* Collapsible Flight Log details */}
        {expanded && (
          <div className="mt-6 space-y-8 border-t border-slate-900/10 pt-6 dark:border-white/10">
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {/* Compact Weekday Odds */}
              <div>
                <h3 className="font-display text-base font-bold">{t.log.weekdayHeading}</h3>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-sky-200/65">
                  {t.log.weekdayCaption(todayWeekdayName, todayWeekdayShare.sharePct)}
                </p>

                <div className="mt-4 grid grid-cols-7 gap-2 items-end h-28">
                  {stats.weekdayShares.map((w) => {
                    const heightPct = Math.max(10, Math.round((w.sharePct / maxWeekdayPct) * 100));
                    return (
                      <div key={w.dayIndex} className="flex h-full flex-col items-center justify-end gap-1.5">
                        <span className="font-mono text-[10px] font-semibold text-slate-500 dark:text-sky-200/70">
                          {w.sharePct}%
                        </span>
                        <div className="flex w-full flex-1 items-end">
                          <div
                            className={`w-full rounded-t-lg transition-all ${
                              w.isToday
                                ? 'bg-gradient-to-t from-amber-500 to-yellow-300 shadow-sm'
                                : 'bg-sky-500/35 dark:bg-sky-300/25'
                            }`}
                            style={{ height: `${heightPct}%` }}
                          />
                        </div>
                        <span
                          className={`text-[11px] font-bold ${
                            w.isToday
                              ? 'text-amber-700 dark:text-amber-300'
                              : 'text-slate-600 dark:text-sky-200/70'
                          }`}
                        >
                          {t.log.weekdaysShort[w.dayIndex]}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Compact Wait Distribution + Top 3 Droughts */}
              <div>
                <h3 className="font-display text-base font-bold">{t.log.gapsHeading}</h3>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-sky-200/65">
                  {t.log.gapsCaption(stats.medianGapDays, stats.meanGapDays)}
                </p>

                <div className="mt-4 space-y-2">
                  {stats.histogram.map((b) => {
                    const widthPct = Math.max(4, Math.round((b.count / maxBucketCount) * 100));
                    return (
                      <div key={b.id} className="flex items-center gap-3 text-xs">
                        <span className="w-12 shrink-0 font-mono font-semibold text-slate-600 dark:text-sky-200/75">
                          {t.log.bucketDays(b.label)}
                        </span>
                        <div className="h-3 flex-1 overflow-hidden rounded-full bg-slate-900/8 dark:bg-white/10">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-sky-400 to-cyan-300"
                            style={{ width: `${widthPct}%` }}
                          />
                        </div>
                        <span className="w-5 shrink-0 text-right font-mono font-bold">
                          {b.count}
                        </span>
                      </div>
                    );
                  })}
                </div>

                {stats.topWaits.length > 0 && (
                  <div className="mt-4">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-sky-200/60">
                      {t.log.topWaitsHeading}
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-2">
                      {stats.topWaits.slice(0, 3).map((g, idx) => (
                        <span
                          key={`${g.fromDate}-${g.toDate}`}
                          className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold bg-slate-900/6 text-slate-700 dark:bg-white/8 dark:text-sky-100"
                        >
                          <span className="font-mono font-bold text-amber-600 dark:text-amber-300">
                            #{idx + 1}
                          </span>
                          <span>{t.log.daysShort(Math.round(g.days))}</span>
                          <span className="opacity-55">
                            ({formatShortDate(g.toDate, locale)})
                          </span>
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Wait Intervals Over Time (Chronological) */}
            <WaitTimelineChart
              stats={stats}
              locale={locale}
              moonById={moonById}
              onSelect={onSelect}
            />

            {/* Brief 3-item FAQ */}
            <div>
              <h3 className="font-display text-base font-bold">{t.log.faqHeading}</h3>
              <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-3">
                {t.log.faqItems.map((item) => (
                  <div
                    key={item.q}
                    className="rounded-2xl p-4 bg-white/65 dark:bg-white/[0.04]"
                  >
                    <p className="font-display text-sm font-bold">{item.q}</p>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-sky-200/75">
                      {item.a}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

interface SiteFooterProps {
  meta: ResetsMeta;
  locale: Locale;
  source: DataSource;
  updatedAt: Date | null;
}

export function SiteFooter({ meta, locale, source, updatedAt }: SiteFooterProps) {
  const t = getDictionary(locale);

  return (
    <footer className="mx-auto flex w-full max-w-5xl flex-col items-center justify-between gap-2 px-6 pt-2 pb-12 text-center text-xs text-slate-700/80 dark:text-sky-200/60 sm:flex-row sm:pb-16 sm:text-left">
      <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 sm:justify-start">
        <span>{t.log.dataSourcePrefix}</span>
        <a
          href={meta.attribution.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 font-semibold underline decoration-dotted underline-offset-4 hover:text-slate-950 dark:hover:text-white"
        >
          <span>{meta.attribution.text}</span>
          <ExternalLink className="h-3 w-3" aria-hidden="true" />
        </a>
        <span className="opacity-50">·</span>
        <a
          href={meta.attribution.license_url}
          target="_blank"
          rel="noopener noreferrer"
          className="underline decoration-dotted underline-offset-4 hover:text-slate-950 dark:hover:text-white"
        >
          {meta.attribution.license}
        </a>
        <span className="opacity-50">·</span>
        {source === 'upstream' && updatedAt ? (
          <span>{t.live.updatedLive(formatClock(updatedAt.toISOString(), locale))}</span>
        ) : (
          <>
            <span>{t.log.updatedAt(formatShortDate(meta.generated_at, locale))}</span>
            <span className="opacity-50">·</span>
            <span>{t.live.snapshotNote}</span>
          </>
        )}
      </div>

      <p>{t.log.unofficialNote}</p>
    </footer>
  );
}
