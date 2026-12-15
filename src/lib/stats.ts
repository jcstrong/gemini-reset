import type {
  ComputedStats,
  GapRecord,
  HistogramBucket,
  MonthlyCount,
  ResetEvent,
  WaitTimelinePoint,
  WeekdayShare,
} from './types';

export const MS_PER_DAY = 86_400_000;
export const DROUGHT_THRESHOLD_DAYS = 20;
const AVG_DAYS_PER_MONTH = 30.4375;

/**
 * Returns true if the event is an actual quota reset (not a limit/policy change).
 */
export function isResetEvent(event: ResetEvent): boolean {
  return event.kind === 'reset';
}

/**
 * Returns true if the event is a limit or policy change (excluded from reset statistics).
 * Handles both `limit_change` and `policy` kinds present in the feed data.
 */
export function isLimitChangeEvent(event: ResetEvent): boolean {
  return event.kind === 'limit_change' || event.kind === 'policy';
}

/**
 * Returns true if the event has been manually reviewed / curated.
 */
export function isReviewedEvent(event: ResetEvent): boolean {
  return event.verification === 'reviewed' || event.verification === 'curated';
}

/**
 * Returns true when the scope string indicates paid tiers only (excluding "free" or "everyone").
 */
export function isPaidOnlyScope(scope: string): boolean {
  const lower = scope.toLowerCase();
  if (lower.includes('free') || lower.includes('everyone')) {
    return false;
  }
  return lower.includes('paid') || lower.includes('pro') || lower.includes('ultra');
}

/**
 * Formats a Date into UTC `YYYY-MM-DD`.
 */
export function toUtcDateKey(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  const d = String(date.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Formats a Date into UTC `YYYY-MM`.
 */
export function toUtcMonthKey(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

/**
 * Sorts events chronologically ascending (oldest first) without mutating the input.
 */
export function sortEventsAsc(events: ResetEvent[]): ResetEvent[] {
  return [...events].sort(
    (a, b) => new Date(a.announced_at).getTime() - new Date(b.announced_at).getTime()
  );
}

/**
 * Computes consecutive gaps (in days) between chronological reset events only.
 * Limit/policy change events are strictly excluded.
 */
export function gapsBetweenResets(events: ResetEvent[]): GapRecord[] {
  const resets = sortEventsAsc(events.filter(isResetEvent));
  const gaps: GapRecord[] = [];

  for (let i = 1; i < resets.length; i++) {
    const prev = resets[i - 1];
    const curr = resets[i];
    const diffMs = new Date(curr.announced_at).getTime() - new Date(prev.announced_at).getTime();
    const rawDays = Math.max(0, diffMs / MS_PER_DAY);
    gaps.push({
      fromEvent: prev,
      toEvent: curr,
      fromDate: prev.announced_at,
      toDate: curr.announced_at,
      days: Number(rawDays.toFixed(2)),
    });
  }

  return gaps;
}

/**
 * Buckets consecutive reset gaps into 5 intervals: 0–2, 2–5, 5–10, 10–20, 20+ days.
 * Lower bound is inclusive, upper bound is exclusive (except 20+ which has no upper bound).
 */
export function histogram(gaps: GapRecord[]): HistogramBucket[] {
  const buckets: HistogramBucket[] = [
    { id: '0-2', label: '0–2', min: 0, max: 2, count: 0 },
    { id: '2-5', label: '2–5', min: 2, max: 5, count: 0 },
    { id: '5-10', label: '5–10', min: 5, max: 10, count: 0 },
    { id: '10-20', label: '10–20', min: 10, max: 20, count: 0 },
    { id: '20+', label: '20+', min: 20, max: null, count: 0 },
  ];

  for (const gap of gaps) {
    const d = gap.days;
    const target = buckets.find((b) => d >= b.min && (b.max === null || d < b.max));
    if (target) {
      target.count += 1;
    }
  }

  return buckets;
}

/**
 * Computes historical share of resets by UTC weekday (Monday = index 0 .. Sunday = index 6).
 * Limit changes are excluded.
 */
export function weekdayShares(events: ResetEvent[], now: Date = new Date()): WeekdayShare[] {
  const resets = events.filter(isResetEvent);
  const total = resets.length;
  const counts = [0, 0, 0, 0, 0, 0, 0]; // Mon..Sun

  for (const ev of resets) {
    const utcDay = new Date(ev.announced_at).getUTCDay(); // 0=Sun, 1=Mon..6=Sat
    const monIndex = (utcDay + 6) % 7;
    counts[monIndex] += 1;
  }

  const todayMonIndex = (now.getUTCDay() + 6) % 7;

  return counts.map((count, dayIndex) => ({
    dayIndex,
    utcDay: (dayIndex + 1) % 7,
    count,
    sharePct: total > 0 ? Math.round((count / total) * 100) : 0,
    isToday: dayIndex === todayMonIndex,
  }));
}

/**
 * Computes continuous monthly counts from the first tracked event month through `now`'s UTC month.
 * Resets are split by `full`, `partial`, and `banked`; limit changes are tracked separately.
 */
export function monthlyCounts(events: ResetEvent[], now: Date = new Date()): MonthlyCount[] {
  if (events.length === 0) return [];

  const sorted = sortEventsAsc(events);
  const firstDate = new Date(sorted[0].announced_at);
  const endDate =
    new Date(sorted[sorted.length - 1].announced_at).getTime() > now.getTime()
      ? new Date(sorted[sorted.length - 1].announced_at)
      : now;

  const map = new Map<string, MonthlyCount>();

  let year = firstDate.getUTCFullYear();
  let month = firstDate.getUTCMonth();
  const endYear = endDate.getUTCFullYear();
  const endMonth = endDate.getUTCMonth();

  while (year < endYear || (year === endYear && month <= endMonth)) {
    const key = `${year}-${String(month + 1).padStart(2, '0')}`;
    map.set(key, {
      monthKey: key,
      year,
      month,
      full: 0,
      partial: 0,
      banked: 0,
      limitChanges: 0,
      totalResets: 0,
    });
    month += 1;
    if (month > 11) {
      month = 0;
      year += 1;
    }
  }

  for (const ev of sorted) {
    const key = toUtcMonthKey(new Date(ev.announced_at));
    const entry = map.get(key);
    if (!entry) continue;

    if (isResetEvent(ev)) {
      entry.totalResets += 1;
      if (ev.reset_type === 'partial') {
        entry.partial += 1;
      } else if (ev.reset_type === 'banked') {
        entry.banked += 1;
      } else {
        entry.full += 1;
      }
    } else if (isLimitChangeEvent(ev)) {
      entry.limitChanges += 1;
    }
  }

  return Array.from(map.values());
}

/**
 * Returns the top N longest consecutive waits between resets, sorted descending by days.
 */
export function topWaits(gaps: GapRecord[], limit = 5): GapRecord[] {
  return [...gaps].sort((a, b) => b.days - a.days).slice(0, limit);
}

/**
 * Computes what percentage of past consecutive gaps are shorter than or equal to the current wait.
 * Returns an integer 0..100.
 */
export function percentileOfCurrentWait(gaps: GapRecord[], currentWaitDays: number): number {
  if (gaps.length === 0) return 0;
  const shorterOrEqual = gaps.filter((g) => g.days <= currentWaitDays).length;
  return Math.round((shorterOrEqual / gaps.length) * 100);
}

/**
 * Computes median of a numeric array.
 */
function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 0) {
    return (sorted[mid - 1] + sorted[mid]) / 2;
  }
  return sorted[mid];
}

/**
 * Master statistics computation from raw events array and reference `now` timestamp.
 * Strictly excludes limit/policy change events from all reset calculations.
 */
export function computeStats(events: ResetEvent[], now: Date = new Date()): ComputedStats {
  const sortedAll = sortEventsAsc(events);
  const resets = sortedAll.filter(isResetEvent);
  const limitChangeEvents = sortedAll.filter(isLimitChangeEvent);

  const fullResets = resets.filter((e) => !e.reset_type || e.reset_type === 'full').length;
  const partialResets = resets.filter((e) => e.reset_type === 'partial').length;
  const bankedResets = resets.filter((e) => e.reset_type === 'banked').length;

  const firstEvent = sortedAll.length > 0 ? sortedAll[0] : null;
  const firstReset = resets.length > 0 ? resets[0] : null;
  const lastReset = resets.length > 0 ? resets[resets.length - 1] : null;

  const todayUtcDate = toUtcDateKey(now);
  const todayResets = resets.filter(
    (e) => toUtcDateKey(new Date(e.announced_at)) === todayUtcDate
  );
  const resetLandedTodayUtc = todayResets.length > 0;

  const gaps = gapsBetweenResets(events);
  const gapDays = gaps.map((g) => g.days);

  const exactDaysSinceLast = lastReset
    ? Math.max(0, (now.getTime() - new Date(lastReset.announced_at).getTime()) / MS_PER_DAY)
    : 0;
  const daysSinceLast = lastReset ? Math.round(exactDaysSinceLast) : 0;

  const meanGapDays =
    gapDays.length > 0
      ? Number((gapDays.reduce((acc, d) => acc + d, 0) / gapDays.length).toFixed(1))
      : 0;
  const medianGapDays = gapDays.length > 0 ? Number(median(gapDays).toFixed(1)) : 0;
  const minGapDays = gapDays.length > 0 ? Number(Math.min(...gapDays).toFixed(1)) : 0;
  const longestGapDays = gapDays.length > 0 ? Number(Math.max(...gapDays).toFixed(1)) : 0;

  let pacePerMonth = 0;
  if (firstReset && resets.length > 0) {
    const spanDays = Math.max(
      1,
      (now.getTime() - new Date(firstReset.announced_at).getTime()) / MS_PER_DAY
    );
    const months = Math.max(1, spanDays / AVG_DAYS_PER_MONTH);
    pacePerMonth = Number((resets.length / months).toFixed(1));
  }

  const currentWaitPercentile = percentileOfCurrentWait(gaps, exactDaysSinceLast);

  return {
    totalResets: resets.length,
    fullResets,
    partialResets,
    bankedResets,
    limitChanges: limitChangeEvents.length,
    lastReset,
    firstReset,
    firstEvent,
    resetLandedTodayUtc,
    todayResets,
    todayUtcDate,
    daysSinceLast,
    exactDaysSinceLast: Number(exactDaysSinceLast.toFixed(2)),
    meanGapDays,
    medianGapDays,
    minGapDays,
    longestGapDays,
    pacePerMonth,
    currentWaitPercentile,
    gaps,
    histogram: histogram(gaps),
    weekdayShares: weekdayShares(events, now),
    monthlyCounts: monthlyCounts(events, now),
    topWaits: topWaits(gaps, 5),
  };
}

/**
 * Builds chronological wait-interval points (oldest to newest), appending the
 * current ongoing wait since the last reset when no reset has landed today (UTC).
 */
export function buildWaitTimeline(stats: ComputedStats): WaitTimelinePoint[] {
  const points: WaitTimelinePoint[] = stats.gaps.map((g) => ({
    id: g.toEvent.id,
    fromDate: g.fromDate,
    toDate: g.toDate,
    days: g.days,
    isOngoing: false,
    isDrought: g.days >= DROUGHT_THRESHOLD_DAYS,
    toEvent: g.toEvent,
  }));

  if (!stats.resetLandedTodayUtc && stats.lastReset && stats.exactDaysSinceLast > 0) {
    points.push({
      id: 'ongoing',
      fromDate: stats.lastReset.announced_at,
      toDate: `${stats.todayUtcDate}T00:00:00.000Z`,
      days: stats.exactDaysSinceLast,
      isOngoing: true,
      isDrought: stats.exactDaysSinceLast >= DROUGHT_THRESHOLD_DAYS,
      toEvent: null,
    });
  }

  return points;
}
