import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  assignResetMoons,
  ODYSSEY_MOON_PALETTE,
  shouldShowLastResetMoon,
} from './moons';
import {
  buildWaitTimeline,
  computeStats,
  gapsBetweenResets,
  histogram,
  isLimitChangeEvent,
  isPaidOnlyScope,
  isResetEvent,
  monthlyCounts,
  percentileOfCurrentWait,
  topWaits,
  weekdayShares,
} from './stats';
import type { ResetsPayload, SummaryPayload } from './types';

const resetsPath = path.resolve(process.cwd(), 'public/data/resets.json');
const summaryPath = path.resolve(process.cwd(), 'public/data/summary.json');

const resetsPayload: ResetsPayload = JSON.parse(fs.readFileSync(resetsPath, 'utf-8'));
const summaryPayload: SummaryPayload = JSON.parse(fs.readFileSync(summaryPath, 'utf-8'));

// Reference timestamp matching summary.json snapshot
const SNAPSHOT_NOW = new Date(summaryPayload.generated_at);

test('computeStats matches summary.json counts and excludes limit changes from resets', () => {
  const stats = computeStats(resetsPayload.data, SNAPSHOT_NOW);

  assert.equal(stats.totalResets, summaryPayload.counts.resets);
  assert.equal(stats.totalResets, 19);
  assert.equal(stats.limitChanges, summaryPayload.counts.limit_changes);
  assert.equal(stats.limitChanges, 11);
  assert.equal(stats.totalResets + stats.limitChanges, resetsPayload.meta.count);

  assert.equal(Math.round(stats.meanGapDays), summaryPayload.mean_gap_days);
  assert.equal(Math.round(stats.longestGapDays), summaryPayload.longest_gap_days);
  assert.equal(stats.pacePerMonth, summaryPayload.pace_per_month);
  assert.equal(stats.daysSinceLast, summaryPayload.days_since_last);
  assert.equal(stats.resetLandedTodayUtc, false);
  assert.equal(stats.todayUtcDate, '2026-12-14');
  assert.equal(stats.lastReset?.id, summaryPayload.last_reset.id);
});

test('gapsBetweenResets computes 18 consecutive gaps and excludes policy/limit changes', () => {
  const gaps = gapsBetweenResets(resetsPayload.data);
  assert.equal(gaps.length, 18);

  for (const g of gaps) {
    assert.equal(isResetEvent(g.fromEvent), true);
    assert.equal(isResetEvent(g.toEvent), true);
    assert.equal(isLimitChangeEvent(g.fromEvent), false);
    assert.ok(g.days >= 0);
  }

  const maxGap = Math.max(...gaps.map((g) => g.days));
  assert.equal(Math.round(maxGap), 44);
});

test('histogram buckets sum to total consecutive gaps', () => {
  const gaps = gapsBetweenResets(resetsPayload.data);
  const buckets = histogram(gaps);

  assert.deepEqual(
    buckets.map((b) => b.id),
    ['0-2', '2-5', '5-10', '10-20', '20+']
  );

  const totalBucketed = buckets.reduce((acc, b) => acc + b.count, 0);
  assert.equal(totalBucketed, gaps.length);
});

test('weekdayShares covers Monday through Sunday and sums to all resets', () => {
  const shares = weekdayShares(resetsPayload.data, SNAPSHOT_NOW);
  assert.equal(shares.length, 7);

  const sumCounts = shares.reduce((acc, s) => acc + s.count, 0);
  assert.equal(sumCounts, 19);

  // 2026-12-14 is a Monday (dayIndex 0)
  assert.equal(shares[0].isToday, true);
  assert.equal(shares.filter((s) => s.isToday).length, 1);
});

test('monthlyCounts covers full span and keeps resets separate from limit changes', () => {
  const months = monthlyCounts(resetsPayload.data, SNAPSHOT_NOW);
  assert.ok(months.length >= 20);
  assert.equal(months[0].monthKey, '2025-04');
  assert.equal(months[months.length - 1].monthKey, '2026-12');

  const totalResets = months.reduce((acc, m) => acc + m.totalResets, 0);
  const totalLimitChanges = months.reduce((acc, m) => acc + m.limitChanges, 0);
  assert.equal(totalResets, 19);
  assert.equal(totalLimitChanges, 11);
});

test('topWaits returns top 5 descending gaps starting with 44 days', () => {
  const gaps = gapsBetweenResets(resetsPayload.data);
  const top = topWaits(gaps, 5);
  assert.equal(top.length, 5);
  assert.equal(Math.round(top[0].days), 44);
  for (let i = 1; i < top.length; i++) {
    assert.ok(top[i - 1].days >= top[i].days);
  }
});

test('percentileOfCurrentWait accurately calculates rank percentage', () => {
  const gaps = gapsBetweenResets(resetsPayload.data);
  assert.equal(percentileOfCurrentWait(gaps, 0), 0);
  assert.equal(percentileOfCurrentWait(gaps, 100), 100);
  const pct = percentileOfCurrentWait(gaps, 8.51);
  assert.ok(pct >= 55 && pct <= 67);
});

test('verdict detects when a reset landed today in UTC', () => {
  const dec5Now = new Date('2026-12-05T23:59:00.000Z');
  const stats = computeStats(resetsPayload.data, dec5Now);
  assert.equal(stats.resetLandedTodayUtc, true);
  assert.equal(stats.todayResets.length, 1);
  assert.equal(stats.daysSinceLast, 0);
});

test('isPaidOnlyScope distinguishes paid-only from all/free scopes', () => {
  assert.equal(isPaidOnlyScope('paid plans'), true);
  assert.equal(isPaidOnlyScope('all paid tiers'), true);
  assert.equal(isPaidOnlyScope('all paid plans'), true);
  assert.equal(isPaidOnlyScope('all plans, paid and free'), false);
  assert.equal(isPaidOnlyScope('everyone'), false);
  assert.equal(isPaidOnlyScope('all'), false);
});

test('assignResetMoons cycles through all 10 Odyssey moon colors chronologically', () => {
  const { resetsNewestFirst, newestFirst, nextMoon } = assignResetMoons(resetsPayload.data);
  assert.equal(ODYSSEY_MOON_PALETTE.length, 10);
  assert.equal(resetsNewestFirst.length, 19);
  assert.equal(newestFirst.length, 30);

  // Oldest reset (#1) gets index 0 (yellow); 11th reset (#11) wraps to yellow; 19th reset (#19) gets index 8 (red)
  const oldest = resetsNewestFirst[resetsNewestFirst.length - 1];
  const eleventh = resetsNewestFirst.find((r) => r.resetNumber === 11);
  const latest = resetsNewestFirst[0];

  assert.equal(oldest.resetNumber, 1);
  assert.equal(oldest.moon?.id, 'yellow');
  assert.equal(eleventh?.moon?.id, 'yellow');
  assert.equal(latest.resetNumber, 19);
  assert.equal(latest.moon?.id, 'red');
  // Next upcoming reset (#20) will unlock index 9 (pale_gold / Moon Kingdom)
  assert.equal(nextMoon.id, 'pale_gold');

  // Policy/limit changes do not receive Power Moons
  const policies = newestFirst.filter((item) => !isResetEvent(item.event));
  assert.equal(policies.length, 11);
  for (const p of policies) {
    assert.equal(p.moon, null);
    assert.equal(p.resetNumber, null);
  }
});

test('buildWaitTimeline orders gaps chronologically and appends ongoing wait when no reset today', () => {
  const stats = computeStats(resetsPayload.data, SNAPSHOT_NOW);
  const timeline = buildWaitTimeline(stats);

  assert.equal(timeline.length, stats.gaps.length + 1);
  assert.equal(timeline[0].isOngoing, false);
  assert.equal(timeline[timeline.length - 1].isOngoing, true);
  assert.equal(timeline[timeline.length - 1].id, 'ongoing');
  assert.equal(timeline[timeline.length - 1].days, stats.exactDaysSinceLast);

  // Completed points stay in chronological ascending order
  for (let i = 1; i < stats.gaps.length; i++) {
    assert.ok(
      new Date(timeline[i - 1].toDate).getTime() <= new Date(timeline[i].toDate).getTime()
    );
  }

  // Drought flag matches the 20+ day threshold
  const droughts = timeline.filter((p) => p.isDrought);
  assert.equal(droughts.length, 4);
  for (const d of droughts) {
    assert.ok(d.days >= 20);
  }

  // On a reset day (UTC), no extra ongoing point is appended
  const dec5Stats = computeStats(resetsPayload.data, new Date('2026-12-05T23:59:00.000Z'));
  const dec5Timeline = buildWaitTimeline(dec5Stats);
  assert.equal(dec5Timeline.length, dec5Stats.gaps.length);
  assert.equal(dec5Timeline.some((p) => p.isOngoing), false);
});

test('shouldShowLastResetMoon stays true for 3 days after the last reset and switches to ghost after', () => {
  // Latest reset in snapshot is 2026-12-05T19:03:00Z
  const sameDayStats = computeStats(resetsPayload.data, new Date('2026-12-05T23:59:00.000Z'));
  assert.equal(shouldShowLastResetMoon(sameDayStats), true);

  const day1Stats = computeStats(resetsPayload.data, new Date('2026-12-06T20:00:00.000Z'));
  assert.equal(day1Stats.resetLandedTodayUtc, false);
  assert.equal(day1Stats.daysSinceLast, 1);
  assert.equal(shouldShowLastResetMoon(day1Stats), true);

  const day3Stats = computeStats(resetsPayload.data, new Date('2026-12-08T19:03:00.000Z'));
  assert.equal(day3Stats.resetLandedTodayUtc, false);
  assert.equal(day3Stats.daysSinceLast, 3);
  assert.equal(shouldShowLastResetMoon(day3Stats), true);

  const day4Stats = computeStats(resetsPayload.data, new Date('2026-12-09T19:03:00.000Z'));
  assert.equal(day4Stats.resetLandedTodayUtc, false);
  assert.equal(day4Stats.daysSinceLast, 4);
  assert.equal(shouldShowLastResetMoon(day4Stats), false);

  // Empty history never shows a reset moon
  const emptyStats = computeStats([], new Date('2026-12-06T00:00:00.000Z'));
  assert.equal(shouldShowLastResetMoon(emptyStats), false);
});
