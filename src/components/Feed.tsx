import { useMemo, useState } from 'react';
import {
  ArrowDownUp,
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  RotateCcw,
  Search,
  Users,
  X,
} from 'lucide-react';
import { Button } from '@/src/components/ui/button';
import {
  formatLocalTimestamp,
  formatMonthHeading,
  formatRelativeTime,
  formatUtcTimestamp,
  getDictionary,
  interpolate,
  type Locale,
} from '@/src/lib/i18n';
import {
  isLimitChangeEvent,
  isPaidOnlyScope,
  isResetEvent,
  isReviewedEvent,
} from '@/src/lib/stats';
import type { ResetEvent } from '@/src/lib/types';

interface FeedProps {
  events: ResetEvent[];
  now: Date;
  locale: Locale;
}

type KindFilter = 'all' | 'resets' | 'limit_changes';
type ScopeFilter = 'all' | 'full' | 'partial' | 'banked' | 'paid_only';
type SortOrder = 'newest' | 'oldest';

const PAGE_SIZE = 10;

export function Feed({ events, now, locale }: FeedProps) {
  const t = getDictionary(locale);

  const [kindFilter, setKindFilter] = useState<KindFilter>('all');
  const [scopeFilter, setScopeFilter] = useState<ScopeFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOrder, setSortOrder] = useState<SortOrder>('newest');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [expandedTextIds, setExpandedTextIds] = useState<Record<string, boolean>>({});
  const [expandedRelatedIds, setExpandedRelatedIds] = useState<Record<string, boolean>>({});

  const filteredEvents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const matches = events.filter((ev) => {
      if (kindFilter === 'resets' && !isResetEvent(ev)) return false;
      if (kindFilter === 'limit_changes' && !isLimitChangeEvent(ev)) return false;

      if (scopeFilter === 'full') {
        if (!isResetEvent(ev) || (ev.reset_type && ev.reset_type !== 'full')) return false;
      } else if (scopeFilter === 'partial') {
        if (!isResetEvent(ev) || ev.reset_type !== 'partial') return false;
      } else if (scopeFilter === 'banked') {
        if (!isResetEvent(ev) || ev.reset_type !== 'banked') return false;
      } else if (scopeFilter === 'paid_only') {
        if (!isPaidOnlyScope(ev.scope)) return false;
      }

      if (q.length > 0) {
        const haystack = [
          ev.text,
          ev.scope,
          ev.source.author,
          ...(ev.related?.map((r) => r.author) ?? []),
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });

    return [...matches].sort((a, b) => {
      const diff = new Date(a.announced_at).getTime() - new Date(b.announced_at).getTime();
      return sortOrder === 'newest' ? -diff : diff;
    });
  }, [events, kindFilter, scopeFilter, searchQuery, sortOrder]);

  const visibleEvents = useMemo(
    () => filteredEvents.slice(0, visibleCount),
    [filteredEvents, visibleCount]
  );

  // Group visible events by UTC month preserving sort order
  const groupedByMonth = useMemo(() => {
    const groups: { key: string; label: string; items: ResetEvent[] }[] = [];
    const indexByKey = new Map<string, number>();

    for (const ev of visibleEvents) {
      const d = new Date(ev.announced_at);
      const year = d.getUTCFullYear();
      const month = d.getUTCMonth();
      const key = `${year}-${String(month + 1).padStart(2, '0')}`;
      const existingIdx = indexByKey.get(key);
      if (existingIdx !== undefined) {
        groups[existingIdx].items.push(ev);
      } else {
        indexByKey.set(key, groups.length);
        groups.push({
          key,
          label: formatMonthHeading(year, month, locale),
          items: [ev],
        });
      }
    }

    return groups;
  }, [visibleEvents, locale]);

  const remaining = Math.max(0, filteredEvents.length - visibleEvents.length);

  const resetAllFilters = () => {
    setKindFilter('all');
    setScopeFilter('all');
    setSearchQuery('');
    setSortOrder('newest');
    setVisibleCount(PAGE_SIZE);
  };

  const toggleText = (id: string) => {
    setExpandedTextIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const toggleRelated = (id: string) => {
    setExpandedRelatedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleKindChange = (next: KindFilter) => {
    setKindFilter(next);
    setVisibleCount(PAGE_SIZE);
  };

  const handleScopeChange = (next: ScopeFilter) => {
    setScopeFilter(next);
    setVisibleCount(PAGE_SIZE);
  };

  const kindOptions: { id: KindFilter; label: string }[] = [
    { id: 'all', label: t.feed.filterAll },
    { id: 'resets', label: t.feed.filterResets },
    { id: 'limit_changes', label: t.feed.filterLimitChanges },
  ];

  const scopeOptions: { id: ScopeFilter; label: string }[] = [
    { id: 'all', label: t.feed.scopeAll },
    { id: 'full', label: t.feed.scopeFull },
    { id: 'partial', label: t.feed.scopePartial },
    { id: 'banked', label: t.feed.scopeBanked },
    { id: 'paid_only', label: t.feed.scopePaidOnly },
  ];

  return (
    <div className="space-y-5" data-testid="announcement-feed">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-500 dark:text-zinc-400">
            {t.feed.eyebrow}
          </p>
          <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
            {t.feed.title}
          </h2>
        </div>

        <p
          data-testid="feed-count"
          className="font-mono text-xs tabular-nums text-zinc-500 dark:text-zinc-400"
        >
          {interpolate(t.feed.resultsCount, {
            shown: visibleEvents.length,
            total: filteredEvents.length,
          })}
        </p>
      </div>

      {/* Toolbar */}
      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/75 p-4 space-y-3">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          {/* Segmented kind control */}
          <div
            role="group"
            aria-label={t.feed.eyebrow}
            className="inline-flex rounded-lg border border-zinc-200 dark:border-zinc-800 bg-zinc-100/80 dark:bg-zinc-950/70 p-1 w-fit"
          >
            {kindOptions.map((opt) => {
              const active = kindFilter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleKindChange(opt.id)}
                  className={
                    active
                      ? 'rounded-md bg-white dark:bg-zinc-800 px-3 py-1.5 text-xs font-semibold text-zinc-950 dark:text-zinc-50 shadow-xs whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500'
                      : 'rounded-md px-3 py-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-200 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500'
                  }
                >
                  {opt.label}
                </button>
              );
            })}
          </div>

          {/* Search & sort */}
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:flex-1 md:max-w-md">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-400 dark:text-zinc-500"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setVisibleCount(PAGE_SIZE);
                }}
                placeholder={t.feed.searchPlaceholder}
                aria-label={t.feed.searchAria}
                className="h-9 w-full rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/70 pl-9 pr-8 text-xs sm:text-sm text-zinc-900 dark:text-zinc-100 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label={t.feed.clearSearch}
                  className="absolute right-2 top-1/2 -translate-y-1/2 inline-flex h-5 w-5 items-center justify-center rounded-sm text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setSortOrder((prev) => (prev === 'newest' ? 'oldest' : 'newest'))}
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50/70 dark:bg-zinc-950/70 px-3 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-950 dark:hover:text-zinc-50 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <ArrowDownUp className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{sortOrder === 'newest' ? t.feed.sortNewest : t.feed.sortOldest}</span>
            </button>
          </div>
        </div>

        {/* Scope filter buttons */}
        <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-zinc-100 dark:border-zinc-800/80">
          {scopeOptions.map((opt) => {
            const active = scopeFilter === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={active}
                onClick={() => handleScopeChange(opt.id)}
                className={
                  active
                    ? 'rounded-md px-2.5 py-1 text-xs font-semibold text-white gemini-gradient-bg whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500'
                    : 'rounded-md border border-zinc-200/90 dark:border-zinc-800 px-2.5 py-1 text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-950 dark:hover:text-zinc-200 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500'
                }
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Grouped Feed Rows */}
      {groupedByMonth.length === 0 ? (
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/75 px-6 py-12 text-center space-y-3">
          <p className="text-base font-medium text-zinc-900 dark:text-zinc-100">
            {t.feed.emptyTitle}
          </p>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            {t.feed.emptyDescription}
          </p>
          <div className="pt-1">
            <Button variant="outline" size="sm" onClick={resetAllFilters}>
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              {t.feed.resetFilters}
            </Button>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/75 overflow-clip">
          {groupedByMonth.map((group) => (
            <div key={group.key}>
              <div className="sticky top-14 z-10 border-y first:border-t-0 border-zinc-200 dark:border-zinc-800 bg-zinc-100/95 dark:bg-zinc-900/95 backdrop-blur-xs px-4 sm:px-6 py-2 flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-[0.12em] text-zinc-600 dark:text-zinc-400">
                  {group.label}
                </h3>
                <span className="font-mono text-[11px] tabular-nums text-zinc-400 dark:text-zinc-500">
                  {group.items.length}
                </span>
              </div>

              <ul className="divide-y divide-zinc-200/80 dark:divide-zinc-800/80">
                {group.items.map((ev) => {
                  const isLimit = isLimitChangeEvent(ev);
                  const reviewed = isReviewedEvent(ev);
                  const isLong = ev.text.length > 190 || ev.text.split('\n').length > 3;
                  const isTextExpanded = Boolean(expandedTextIds[ev.id]);
                  const isRelatedExpanded = Boolean(expandedRelatedIds[ev.id]);
                  const relatedPosts = ev.related ?? [];
                  const uniqueRelatedAuthors = Array.from(
                    new Set(relatedPosts.map((r) => `@${r.author}`))
                  );

                  const typeBadgeLabel = isLimit
                    ? t.badges.limitChange
                    : ev.reset_type === 'partial'
                    ? t.badges.partial
                    : ev.reset_type === 'banked'
                    ? t.badges.banked
                    : t.badges.full;

                  return (
                    <li
                      key={ev.id}
                      data-testid="feed-row"
                      data-kind={isLimit ? 'limit_change' : 'reset'}
                      className={
                        isLimit
                          ? 'px-4 sm:px-6 py-4 sm:py-5 bg-zinc-50/50 dark:bg-zinc-950/35'
                          : 'px-4 sm:px-6 py-4 sm:py-5'
                      }
                    >
                      <div className="space-y-2.5">
                        {/* Top metadata bar */}
                        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                            <span
                              className={
                                isLimit
                                  ? 'inline-flex items-center gap-1.5 font-medium text-zinc-500 dark:text-zinc-400'
                                  : 'inline-flex items-center gap-1.5 font-semibold text-blue-600 dark:text-blue-400'
                              }
                            >
                              {isLimit ? (
                                <span
                                  className="h-2 w-2 rounded-full border-[1.5px] border-zinc-400 dark:border-zinc-500"
                                  aria-hidden="true"
                                />
                              ) : (
                                <span
                                  className="h-2 w-2 rounded-full gemini-gradient-bg"
                                  aria-hidden="true"
                                />
                              )}
                              {typeBadgeLabel}
                            </span>

                            <span className="text-zinc-300 dark:text-zinc-700" aria-hidden="true">
                              ·
                            </span>

                            <span className="text-zinc-600 dark:text-zinc-400">
                              {ev.scope}
                            </span>

                            <span className="text-zinc-300 dark:text-zinc-700" aria-hidden="true">
                              ·
                            </span>

                            <span
                              className={
                                reviewed
                                  ? 'font-mono text-[11px] text-zinc-600 dark:text-zinc-300'
                                  : 'font-mono text-[11px] text-zinc-400 dark:text-zinc-500'
                              }
                            >
                              {reviewed ? t.badges.reviewed : t.badges.auto}
                            </span>

                            {typeof ev.days_after_previous === 'number' && !isLimit && (
                              <>
                                <span className="text-zinc-300 dark:text-zinc-700" aria-hidden="true">
                                  ·
                                </span>
                                <span className="font-mono text-[11px] tabular-nums text-zinc-500 dark:text-zinc-400">
                                  {interpolate(t.feed.afterPrevious, {
                                    n: ev.days_after_previous,
                                  })}
                                </span>
                              </>
                            )}
                          </div>

                          <div
                            className="flex items-center gap-2 font-mono text-xs tabular-nums text-zinc-500 dark:text-zinc-400"
                            title={formatLocalTimestamp(ev.announced_at, locale)}
                          >
                            <span className="font-medium text-zinc-700 dark:text-zinc-300">
                              {formatRelativeTime(ev.announced_at, now, locale)}
                            </span>
                            <span className="text-zinc-300 dark:text-zinc-700" aria-hidden="true">
                              ·
                            </span>
                            <span>{formatUtcTimestamp(ev.announced_at, locale)}</span>
                          </div>
                        </div>

                        {/* Announcement body (untranslated source text preserving line breaks) */}
                        <div className="space-y-1.5">
                          <p
                            className={
                              isLimit
                                ? `whitespace-pre-line text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed ${
                                    isLong && !isTextExpanded ? 'line-clamp-2' : ''
                                  }`
                                : `whitespace-pre-line text-[15px] text-zinc-800 dark:text-zinc-200 leading-relaxed ${
                                    isLong && !isTextExpanded ? 'line-clamp-2' : ''
                                  }`
                            }
                          >
                            {isLong && !isTextExpanded
                              ? ev.text.replace(/\n+/g, ' ').replace(/\s+/g, ' ').trim()
                              : ev.text}
                          </p>

                          {isLong && (
                            <button
                              type="button"
                              onClick={() => toggleText(ev.id)}
                              aria-expanded={isTextExpanded}
                              className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline underline-offset-4 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-sm"
                            >
                              {isTextExpanded ? (
                                <>
                                  <span>{t.feed.collapseText}</span>
                                  <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                                </>
                              ) : (
                                <>
                                  <span>{t.feed.expandText}</span>
                                  <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                                </>
                              )}
                            </button>
                          )}
                        </div>

                        {/* Bottom actions: author + X link + related posts disclosure */}
                        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 pt-1 text-xs">
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
                            <a
                              href={ev.source.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 font-medium text-zinc-700 dark:text-zinc-300 hover:text-blue-600 dark:hover:text-blue-400 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-sm"
                            >
                              <span className="font-mono">@{ev.source.author}</span>
                              <span className="text-zinc-400 dark:text-zinc-600" aria-hidden="true">
                                ·
                              </span>
                              <span>{t.feed.viewOnX}</span>
                              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                            </a>

                            {relatedPosts.length > 0 && (
                              <button
                                type="button"
                                onClick={() => toggleRelated(ev.id)}
                                aria-expanded={isRelatedExpanded}
                                className="inline-flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-zinc-200 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-sm"
                              >
                                <Users className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>
                                  {interpolate(t.feed.alsoPostedBy, {
                                    authors: uniqueRelatedAuthors.join(', '),
                                  })}
                                </span>
                                {isRelatedExpanded ? (
                                  <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                                ) : (
                                  <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                                )}
                              </button>
                            )}
                          </div>
                        </div>

                        {/* Expanded related posts */}
                        {isRelatedExpanded && relatedPosts.length > 0 && (
                          <div className="mt-2 border-t border-zinc-200/70 dark:border-zinc-800/70 pt-2.5 pl-3 space-y-1.5">
                            {relatedPosts.map((rel) => (
                              <div
                                key={rel.id}
                                className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500 dark:text-zinc-400"
                              >
                                <div className="flex items-center gap-2">
                                  <a
                                    href={rel.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1 font-mono text-zinc-700 dark:text-zinc-300 hover:text-blue-600 dark:hover:text-blue-400 hover:underline underline-offset-4"
                                  >
                                    @{rel.author}
                                    <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                                  </a>
                                  <span className="text-zinc-400 dark:text-zinc-600" aria-hidden="true">
                                    ·
                                  </span>
                                  <span>{rel.role}</span>
                                </div>
                                <span className="font-mono text-[11px] tabular-nums">
                                  {formatUtcTimestamp(rel.announced_at, locale)}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      )}

      {remaining > 0 && (
        <div className="flex justify-center pt-1">
          <Button
            variant="outline"
            onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
          >
            {interpolate(t.feed.showMore, { n: remaining })}
          </Button>
        </div>
      )}
    </div>
  );
}
