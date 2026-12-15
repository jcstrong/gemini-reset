export type EventKind = 'reset' | 'limit_change' | 'policy';

export type ResetType = 'full' | 'partial' | 'banked';

export type VerificationStatus = 'provisional' | 'reviewed' | 'curated';

export interface EventSource {
  type: 'x_post';
  author: string;
  url: string;
}

export interface RelatedPost {
  id: string;
  role: string;
  author: string;
  url: string;
  announced_at: string;
}

export interface ResetEvent {
  id: string;
  kind: EventKind;
  reset_type?: ResetType | null;
  scope: string;
  announced_at: string;
  usable_until: string | null;
  text: string;
  verification: VerificationStatus;
  source: EventSource;
  related?: RelatedPost[];
  permalink?: string;
  days_after_previous?: number | null;
}

export interface ResetsMeta {
  api_version: string;
  generated_at: string;
  count: number;
  attribution: {
    text: string;
    url: string;
    html: string;
    license: string;
    license_url: string;
  };
}

export interface ResetsPayload {
  data: ResetEvent[];
  meta: ResetsMeta;
}

export interface SummaryDefinitions {
  reset: string;
  banked: string;
  partial: string;
  limit_change: string;
}

export interface SummaryPayload {
  site: {
    id: string;
    name: string;
    product: string;
    vendor: string;
    origin: string;
  };
  generated_at: string;
  last_reset: {
    at: string;
    id: string;
    url: string;
    author: string;
    type: string;
    scope: string;
    usable_until: string | null;
    permalink: string;
  };
  counts: {
    resets: number;
    banked: number;
    partial: number;
    limit_changes: number;
  };
  mean_gap_days: number;
  longest_gap_days: number;
  pace_per_month: number;
  first_reset_at: string;
  days_since_last: number;
  definitions: SummaryDefinitions;
}

export interface GapRecord {
  fromEvent: ResetEvent;
  toEvent: ResetEvent;
  fromDate: string;
  toDate: string;
  days: number;
}

export interface WaitTimelinePoint {
  /** Unique React key: `toEvent.id` for completed gaps, `'ongoing'` for current wait */
  id: string;
  fromDate: string;
  toDate: string;
  /** Exact wait in days (rounded to 2 decimals) */
  days: number;
  /** True for the current ongoing wait since the latest reset */
  isOngoing: boolean;
  /** True when wait falls into the 20+ days drought tier */
  isDrought: boolean;
  /** The reset event that ended this wait; null for ongoing wait */
  toEvent: ResetEvent | null;
}

export interface HistogramBucket {
  id: '0-2' | '2-5' | '5-10' | '10-20' | '20+';
  label: string;
  min: number;
  max: number | null;
  count: number;
}

export interface WeekdayShare {
  /** 0 = Monday .. 6 = Sunday (ISO weekday index for Mon-Sun strip) */
  dayIndex: number;
  /** JS UTC getUTCDay() value: 1=Mon..6=Sat, 0=Sun */
  utcDay: number;
  count: number;
  sharePct: number;
  isToday: boolean;
}

export interface MonthlyCount {
  /** YYYY-MM */
  monthKey: string;
  year: number;
  month: number; // 0-11
  full: number;
  partial: number;
  banked: number;
  limitChanges: number;
  totalResets: number;
}

export interface ComputedStats {
  totalResets: number;
  fullResets: number;
  partialResets: number;
  bankedResets: number;
  limitChanges: number;
  lastReset: ResetEvent | null;
  firstReset: ResetEvent | null;
  firstEvent: ResetEvent | null;
  resetLandedTodayUtc: boolean;
  todayResets: ResetEvent[];
  todayUtcDate: string; // YYYY-MM-DD
  daysSinceLast: number;
  exactDaysSinceLast: number;
  meanGapDays: number;
  medianGapDays: number;
  minGapDays: number;
  longestGapDays: number;
  pacePerMonth: number;
  currentWaitPercentile: number;
  gaps: GapRecord[];
  histogram: HistogramBucket[];
  weekdayShares: WeekdayShare[];
  monthlyCounts: MonthlyCount[];
  topWaits: GapRecord[];
}
