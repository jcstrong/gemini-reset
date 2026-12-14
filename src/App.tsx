import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, RotateCcw } from 'lucide-react';
import { AboutData } from '@/src/components/AboutData';
import { Faq } from '@/src/components/Faq';
import { Feed } from '@/src/components/Feed';
import { Footer } from '@/src/components/Footer';
import { GapHistogram } from '@/src/components/GapHistogram';
import { MonthlyChart } from '@/src/components/MonthlyChart';
import { Nav } from '@/src/components/Nav';
import { StatTiles } from '@/src/components/StatTiles';
import { StatusHero } from '@/src/components/StatusHero';
import { Timeline } from '@/src/components/Timeline';
import { Button } from '@/src/components/ui/button';
import { Skeleton } from '@/src/components/ui/skeleton';
import { WaitGauge } from '@/src/components/WaitGauge';
import { WeekdayStrip } from '@/src/components/WeekdayStrip';
import { getDictionary, type Locale } from '@/src/lib/i18n';
import { computeStats } from '@/src/lib/stats';
import type {
  ResetsPayload,
  SummaryDefinitions,
  SummaryPayload,
} from '@/src/lib/types';

const THEME_STORAGE_KEY = 'gemini-reset-theme';
const LANG_STORAGE_KEY = 'gemini-reset-lang';

const FALLBACK_DEFINITIONS: SummaryDefinitions = {
  reset: 'The usage counters were flushed, so a limit that had been reached works again.',
  banked:
    'A reset each person applies themselves, at a time they choose, instead of one that lands on everyone at once. When the announcement gives a deadline, it is in usable_until.',
  partial: 'A reset that covered part of the quota or a subset of users.',
  limit_change:
    'The ceiling itself moved. Nothing was flushed, so a limit change is not counted as a reset.',
};

function getInitialTheme(): 'dark' | 'light' {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // ignore storage errors
  }
  return 'dark';
}

function getInitialLocale(): Locale {
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'en' || saved === 'zh') return saved;
  } catch {
    // ignore storage errors
  }
  return 'en';
}

function DashboardSkeleton({ label }: { label: string }) {
  return (
    <div className="space-y-10" role="status" aria-label={label}>
      <div className="space-y-4">
        <Skeleton className="h-4 w-48" />
        <Skeleton className="h-11 w-full max-w-2xl" />
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 p-6 space-y-5">
          <div className="flex items-center gap-3">
            <Skeleton className="h-9 w-9 rounded-lg" />
            <div className="space-y-2 flex-1">
              <Skeleton className="h-7 w-52" />
              <Skeleton className="h-4 w-72" />
            </div>
          </div>
          <div className="border-t border-zinc-200 dark:border-zinc-800 pt-5 space-y-3">
            <Skeleton className="h-4 w-64" />
            <Skeleton className="h-5 w-full max-w-xl" />
            <Skeleton className="h-4 w-80" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Skeleton className="col-span-2 h-24 rounded-xl" />
        <Skeleton className="h-24 rounded-xl" />
        <Skeleton className="h-24 rounded-xl" />
        <Skeleton className="h-24 rounded-xl" />
        <Skeleton className="h-24 rounded-xl" />
        <Skeleton className="h-24 rounded-xl" />
        <Skeleton className="h-24 rounded-xl" />
      </div>

      <Skeleton className="h-44 w-full rounded-xl" />
      <Skeleton className="h-64 w-full rounded-xl" />
    </div>
  );
}

export default function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>(getInitialTheme);
  const [locale, setLocale] = useState<Locale>(getInitialLocale);
  const [resetsData, setResetsData] = useState<ResetsPayload | null>(null);
  const [summaryData, setSummaryData] = useState<SummaryPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [now] = useState<Date>(() => new Date());

  const t = getDictionary(locale);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = locale === 'zh' ? 'zh-CN' : 'en';
    try {
      localStorage.setItem(LANG_STORAGE_KEY, locale);
    } catch {
      // ignore
    }
  }, [locale]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [resetsRes, summaryRes] = await Promise.all([
        fetch('/data/resets.json'),
        fetch('/data/summary.json').catch(() => null),
      ]);

      if (!resetsRes.ok) {
        throw new Error(`HTTP ${resetsRes.status}`);
      }

      const resetsJson = (await resetsRes.json()) as ResetsPayload;
      if (!resetsJson || !Array.isArray(resetsJson.data)) {
        throw new Error('Malformed resets.json payload');
      }
      setResetsData(resetsJson);

      if (summaryRes && summaryRes.ok) {
        const summaryJson = (await summaryRes.json()) as SummaryPayload;
        setSummaryData(summaryJson);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const stats = useMemo(
    () => (resetsData ? computeStats(resetsData.data, now) : null),
    [resetsData, now]
  );

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const toggleLocale = useCallback(() => {
    setLocale((prev) => (prev === 'en' ? 'zh' : 'en'));
  }, []);

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-950 dark:bg-zinc-950 dark:text-zinc-50 flex flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-zinc-900 focus:px-3 focus:py-2 focus:text-xs focus:font-medium focus:text-white"
      >
        {t.skipToContent}
      </a>

      <Nav
        locale={locale}
        onToggleLocale={toggleLocale}
        theme={theme}
        onToggleTheme={toggleTheme}
      />

      <main
        id="main-content"
        className="mx-auto w-full max-w-6xl flex-1 px-4 sm:px-6 lg:px-8 pt-8 sm:pt-12 pb-6"
      >
        {loading ? (
          <DashboardSkeleton label={t.loading.label} />
        ) : error || !resetsData || !stats ? (
          <div
            role="alert"
            data-testid="error-state"
            className="mx-auto max-w-lg rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/75 p-8 text-center space-y-4 my-12"
          >
            <div className="mx-auto inline-flex h-11 w-11 items-center justify-center rounded-full bg-zinc-100 dark:bg-zinc-800 text-zinc-700 dark:text-zinc-300">
              <AlertCircle className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="space-y-1.5">
              <h1 className="text-lg font-semibold text-zinc-950 dark:text-zinc-50">
                {t.error.title}
              </h1>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                {t.error.description}
              </p>
            </div>
            <Button onClick={() => void loadData()}>
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              {t.error.retry}
            </Button>
          </div>
        ) : (
          <div className="space-y-14 sm:space-y-16">
            {/* 1. Hero / Status + Stat Tiles + 2. Wait Gauge */}
            <section id="status" className="space-y-4">
              <StatusHero stats={stats} now={now} locale={locale} />
              <StatTiles stats={stats} locale={locale} />
              <WaitGauge stats={stats} locale={locale} />
            </section>

            {/* 3. History Timeline + Monthly Bar Chart */}
            <section id="history" className="space-y-4">
              <Timeline events={resetsData.data} now={now} locale={locale} />
              <MonthlyChart
                months={stats.monthlyCounts}
                locale={locale}
                theme={theme}
              />
            </section>

            {/* 4. Weekday Strip "Will it reset today?" */}
            <section id="odds">
              <WeekdayStrip shares={stats.weekdayShares} locale={locale} />
            </section>

            {/* 5. Gap Analysis (Histogram + Top 5 longest waits) */}
            <section id="gaps">
              <GapHistogram
                buckets={stats.histogram}
                topWaits={stats.topWaits}
                locale={locale}
                theme={theme}
              />
            </section>

            {/* 6. Announcement Feed */}
            <section id="feed">
              <Feed events={resetsData.data} now={now} locale={locale} />
            </section>

            {/* 7. FAQ Accordion */}
            <section id="faq">
              <Faq stats={stats} locale={locale} />
            </section>

            {/* 8. About the Data */}
            <section id="data">
              <AboutData
                meta={resetsData.meta}
                definitions={summaryData?.definitions ?? FALLBACK_DEFINITIONS}
                locale={locale}
              />
            </section>
          </div>
        )}
      </main>

      <Footer locale={locale} />
    </div>
  );
}
