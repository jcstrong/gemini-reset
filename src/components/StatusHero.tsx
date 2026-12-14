import { ArrowUpRight, CheckCircle2, Clock } from 'lucide-react';
import {
  formatLocalTimestamp,
  formatRelativeTime,
  formatShortUtcDate,
  formatUtcTimestamp,
  getDictionary,
  interpolate,
  type Locale,
} from '@/src/lib/i18n';
import type { ComputedStats } from '@/src/lib/types';

interface StatusHeroProps {
  stats: ComputedStats;
  now: Date;
  locale: Locale;
}

export function StatusHero({ stats, now, locale }: StatusHeroProps) {
  const t = getDictionary(locale);
  const { lastReset, resetLandedTodayUtc } = stats;
  const formattedToday = formatShortUtcDate(now.toISOString(), locale);

  const firstLine = lastReset
    ? lastReset.text
        .split('\n')
        .map((line) => line.trim())
        .find((line) => line.length > 0) ?? lastReset.text
    : '';

  const resetTypeLabel =
    lastReset?.reset_type === 'partial'
      ? t.badges.partial
      : lastReset?.reset_type === 'banked'
      ? t.badges.banked
      : t.badges.full;

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-500 dark:text-zinc-400">
          <span>{t.hero.eyebrow}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums normal-case tracking-normal text-xs font-medium">
            {formattedToday} · UTC
          </span>
        </div>

        <h1 className="text-balance max-w-3xl text-3xl sm:text-4xl lg:text-[2.75rem] font-semibold tracking-tight text-zinc-950 dark:text-zinc-50 leading-[1.12]">
          {t.hero.title}
        </h1>
      </div>

      {/* Primary Verdict Panel */}
      <div
        data-testid="status-verdict"
        className={
          resetLandedTodayUtc
            ? 'relative overflow-hidden rounded-xl border border-blue-500/40 dark:border-violet-500/40 bg-white dark:bg-zinc-900/90 p-6 sm:p-7 shadow-xs'
            : 'rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/75 p-6 sm:p-7 shadow-xs'
        }
      >
        {resetLandedTodayUtc && (
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-1 gemini-gradient-bg"
            aria-hidden="true"
          />
        )}

        <div className="space-y-2">
          <div className="flex items-center gap-3">
            {resetLandedTodayUtc ? (
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg gemini-gradient-bg text-white shrink-0">
                <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
              </span>
            ) : (
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 dark:border-zinc-700 bg-zinc-100 dark:bg-zinc-800/80 text-zinc-600 dark:text-zinc-300 shrink-0">
                <Clock className="h-5 w-5" aria-hidden="true" />
              </span>
            )}
            <p
              className={
                resetLandedTodayUtc
                  ? 'text-2xl sm:text-3xl font-semibold tracking-tight gemini-gradient-text'
                  : 'text-2xl sm:text-3xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100'
              }
            >
              {resetLandedTodayUtc ? t.hero.verdictYes : t.hero.verdictNo}
            </p>
          </div>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            {interpolate(
              resetLandedTodayUtc ? t.hero.verdictSubYes : t.hero.verdictSubNo,
              { date: formattedToday }
            )}
          </p>
        </div>

        {/* Last Reset Details separated by hairline divider (no nested card box) */}
        <div className="mt-6 border-t border-zinc-200 dark:border-zinc-800 pt-5">
          {lastReset ? (
            <div className="space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-xs">
                  <span className="font-semibold uppercase tracking-[0.12em] text-zinc-500 dark:text-zinc-400">
                    {t.hero.lastResetLabel}
                  </span>
                  <span className="text-zinc-300 dark:text-zinc-700" aria-hidden="true">
                    ·
                  </span>
                  <span className="font-medium text-zinc-900 dark:text-zinc-100 tabular-nums">
                    {formatRelativeTime(lastReset.announced_at, now, locale)}
                  </span>
                  <span className="text-zinc-300 dark:text-zinc-700" aria-hidden="true">
                    ·
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-medium text-blue-600 dark:text-blue-400">
                    <span className="h-1.5 w-1.5 rounded-full gemini-gradient-bg" aria-hidden="true" />
                    {resetTypeLabel}
                  </span>
                  <span className="text-zinc-500 dark:text-zinc-400">
                    ({lastReset.scope})
                  </span>
                </div>

                <a
                  href={lastReset.source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-sm whitespace-nowrap shrink-0"
                >
                  <span className="font-mono">@{lastReset.source.author}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="sr-only">{t.hero.viewPost}</span>
                </a>
              </div>

              <blockquote className="text-[15px] sm:text-base text-zinc-800 dark:text-zinc-200 leading-relaxed">
                “{firstLine}”
              </blockquote>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 font-mono text-xs tabular-nums text-zinc-500 dark:text-zinc-400">
                <div>
                  <span className="text-zinc-400 dark:text-zinc-500 mr-1.5">{t.hero.utcLabel}</span>
                  <span>{formatUtcTimestamp(lastReset.announced_at, locale)}</span>
                </div>
                <div>
                  <span className="text-zinc-400 dark:text-zinc-500 mr-1.5">{t.hero.localLabel}</span>
                  <span>{formatLocalTimestamp(lastReset.announced_at, locale)}</span>
                </div>
              </div>
            </div>
          ) : (
            <p className="text-sm text-zinc-500 dark:text-zinc-400">{t.hero.noResetRecorded}</p>
          )}
        </div>
      </div>
    </div>
  );
}
