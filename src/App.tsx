import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, RotateCcw, X } from 'lucide-react';
import { HeroStage } from '@/src/components/HeroStage';
import { KingdomBackdrop } from '@/src/components/KingdomBackdrop';
import { MoonCollection } from '@/src/components/MoonCollection';
import { MoonDetailModal } from '@/src/components/MoonDetailModal';
import { OdysseyLog, SiteFooter } from '@/src/components/OdysseyLog';
import { TopHud } from '@/src/components/TopHud';
import { formatClock, getDictionary, type Locale } from '@/src/lib/i18n';
import {
  MIN_POLL_GAP_MS,
  POLL_INTERVAL_MS,
  SNAPSHOT_RESETS_URL,
  UPSTREAM_RESETS_URL,
  fetchResetsPayload,
  findNewResets,
  type DataSource,
} from '@/src/lib/liveData';
import { assignResetMoons, type DecoratedResetEvent } from '@/src/lib/moons';
import { computeStats } from '@/src/lib/stats';
import type { ResetEvent, ResetsPayload } from '@/src/lib/types';

const THEME_STORAGE_KEY = 'gemini-reset-theme';
const LANG_STORAGE_KEY = 'gemini-reset-lang';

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
  if (typeof navigator !== 'undefined' && navigator.language.toLowerCase().startsWith('zh')) {
    return 'zh';
  }
  return 'en';
}

export default function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>(getInitialTheme);
  const [locale, setLocale] = useState<Locale>(getInitialLocale);
  const [resetsData, setResetsData] = useState<ResetsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedItem, setSelectedItem] = useState<DecoratedResetEvent | null>(null);
  const [now, setNow] = useState<Date>(() => new Date());
  const [source, setSource] = useState<DataSource>('snapshot');
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);
  const [freshResets, setFreshResets] = useState<ResetEvent[]>([]);
  const latestPayloadRef = useRef<ResetsPayload | null>(null);
  const lastPollAtRef = useRef(0);
  const pollingRef = useRef(false);

  const t = getDictionary(locale);
  const isDark = theme === 'dark';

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
    document.title = t.meta.pageTitle;
    try {
      localStorage.setItem(LANG_STORAGE_KEY, locale);
    } catch {
      // ignore
    }
  }, [locale, t.meta.pageTitle]);

  // One loader for the first paint and for background refreshes: the upstream tracker first
  // (CORS is open, edge-cached 5 min), the bundled snapshot as fallback. A background refresh
  // never touches the loading or error state — it only replaces data on success, so a flaky
  // upstream degrades to "still showing the last good data" instead of an error screen.
  const loadData = useCallback(async (opts: { initial: boolean }) => {
    if (pollingRef.current) return;
    pollingRef.current = true;
    try {
      let payload = await fetchResetsPayload(UPSTREAM_RESETS_URL, { cache: 'no-cache' });
      let nextSource: DataSource = 'upstream';
      if (!payload) {
        payload = await fetchResetsPayload(SNAPSHOT_RESETS_URL);
        nextSource = 'snapshot';
      }
      lastPollAtRef.current = Date.now();
      if (!payload) {
        if (opts.initial) setError('Failed to load data');
        return;
      }
      const arrived = findNewResets(latestPayloadRef.current, payload);
      latestPayloadRef.current = payload;
      setResetsData(payload);
      setSource(nextSource);
      setUpdatedAt(new Date());
      setError(null);
      if (!opts.initial && arrived.length > 0) {
        setFreshResets((prev) => [...arrived, ...prev]);
      }
    } finally {
      pollingRef.current = false;
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData({ initial: true });
  }, [loadData]);

  // Background refresh: every POLL_INTERVAL_MS, and again when the tab comes back to the
  // foreground (throttled by MIN_POLL_GAP_MS so quick tab flips do not hammer the upstream).
  useEffect(() => {
    const timer = window.setInterval(() => void loadData({ initial: false }), POLL_INTERVAL_MS);
    const onForeground = () => {
      if (document.visibilityState !== 'visible') return;
      if (Date.now() - lastPollAtRef.current < MIN_POLL_GAP_MS) return;
      void loadData({ initial: false });
    };
    document.addEventListener('visibilitychange', onForeground);
    window.addEventListener('focus', onForeground);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onForeground);
      window.removeEventListener('focus', onForeground);
    };
  }, [loadData]);

  // "Day N since the last reset" has to roll over on its own, so `now` ticks once a minute.
  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  // The "a reset just landed" toast clears itself after half a minute (or on dismiss).
  useEffect(() => {
    if (freshResets.length === 0) return;
    const timer = window.setTimeout(() => setFreshResets([]), 30_000);
    return () => window.clearTimeout(timer);
  }, [freshResets]);

  const stats = useMemo(
    () => (resetsData ? computeStats(resetsData.data, now) : null),
    [resetsData, now]
  );

  const moonAssignment = useMemo(
    () => (resetsData ? assignResetMoons(resetsData.data) : null),
    [resetsData]
  );

  const lastResetDecorated = useMemo(() => {
    if (!stats?.lastReset || !moonAssignment) return null;
    return moonAssignment.byId.get(stats.lastReset.id) ?? null;
  }, [stats, moonAssignment]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const toggleLocale = useCallback(() => {
    setLocale((prev) => (prev === 'en' ? 'zh' : 'en'));
  }, []);

  return (
    <div className="relative min-h-svh flex flex-col">
      <KingdomBackdrop isDark={isDark} />

      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-slate-950 focus:px-4 focus:py-2 focus:text-xs focus:font-bold focus:text-white"
      >
        {t.meta.skipToContent}
      </a>

      <TopHud
        locale={locale}
        onToggleLocale={toggleLocale}
        theme={theme}
        onToggleTheme={toggleTheme}
        totalMoons={stats?.totalResets ?? null}
      />

      <main id="main-content" className="flex-1">
        {loading ? (
          <div
            role="status"
            aria-label={t.loading.label}
            className="flex min-h-[calc(100svh-5rem)] flex-col items-center justify-center gap-4 px-4 text-center"
          >
            <div className="h-24 w-24 rounded-full bg-sky-300/35 blur-md animate-pulse" />
            <p className="font-display text-base font-bold text-slate-800 dark:text-sky-100">
              {t.loading.caption}
            </p>
          </div>
        ) : error || !resetsData || !stats || !moonAssignment ? (
          <div
            role="alert"
            className="mx-auto my-20 max-w-md rounded-3xl border p-8 text-center backdrop-blur-xl odyssey-card bg-white/85 border-white text-slate-900 dark:bg-slate-950/70 dark:border-white/15 dark:text-sky-50"
          >
            <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-rose-500/15 text-rose-500 dark:text-rose-300">
              <AlertCircle className="h-6 w-6" aria-hidden="true" />
            </div>
            <h1 className="mt-4 font-display text-xl font-bold">{t.error.title}</h1>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-sky-200/75">
              {t.error.description}
            </p>
            <button
              type="button"
              onClick={() => void loadData({ initial: !resetsData })}
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-amber-400 px-5 py-2.5 font-display text-sm font-bold text-amber-950 shadow-md transition hover:scale-[1.03] active:scale-95 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>{t.error.retry}</span>
            </button>
          </div>
        ) : (
          <>
            {/* The Single Protagonist */}
            <HeroStage
              stats={stats}
              locale={locale}
              isDark={isDark}
              lastResetDecorated={lastResetDecorated}
              nextMoon={moonAssignment.nextMoon}
            />

            {/* Supporting Cast 1: Flight Log & Patterns (expanded by default) */}
            <OdysseyLog
              stats={stats}
              locale={locale}
              moonById={moonAssignment.byId}
              onSelect={setSelectedItem}
            />

            {/* Supporting Cast 2: Collected 10-color Power Moons (collapsed by default) */}
            <MoonCollection
              allItems={moonAssignment.newestFirst}
              resetItems={moonAssignment.resetsNewestFirst}
              locale={locale}
              onSelect={setSelectedItem}
            />

            <SiteFooter
              meta={resetsData.meta}
              locale={locale}
              source={source}
              updatedAt={updatedAt}
            />
          </>
        )}
      </main>

      {/* Only shows when a background refresh discovers a reset that was not there at load time. */}
      {freshResets.length > 0 && (
        <div
          role="status"
          aria-live="polite"
          className="pointer-events-none fixed inset-x-0 bottom-5 z-50 flex justify-center px-4"
        >
          <div className="pointer-events-auto inline-flex max-w-full items-center gap-3 rounded-full py-2.5 pl-5 pr-2 text-sm font-semibold backdrop-blur-md odyssey-pill bg-white/90 text-slate-900 border border-white/70 shadow-lg dark:bg-slate-900/80 dark:text-amber-100 dark:border-white/15">
            <span
              aria-hidden="true"
              className="h-2.5 w-2.5 shrink-0 rounded-full bg-amber-400 animate-pulse"
            />
            <span>{t.live.newResetToast(freshResets.length)}</span>
            <button
              type="button"
              onClick={() => setFreshResets([])}
              className="inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs font-bold cursor-pointer transition hover:scale-[1.03] active:scale-95 bg-amber-400 text-amber-950"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.live.dismiss}</span>
            </button>
          </div>
        </div>
      )}

      <MoonDetailModal
        item={selectedItem}
        locale={locale}
        isDark={isDark}
        onClose={() => setSelectedItem(null)}
      />
    </div>
  );
}
