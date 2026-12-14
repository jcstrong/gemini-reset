import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, RotateCcw } from 'lucide-react';
import { HeroStage } from '@/src/components/HeroStage';
import { KingdomBackdrop } from '@/src/components/KingdomBackdrop';
import { MoonCollection } from '@/src/components/MoonCollection';
import { MoonDetailModal } from '@/src/components/MoonDetailModal';
import { OdysseyLog } from '@/src/components/OdysseyLog';
import { TopHud } from '@/src/components/TopHud';
import { getDictionary, type Locale } from '@/src/lib/i18n';
import { assignResetMoons, type DecoratedResetEvent } from '@/src/lib/moons';
import { computeStats } from '@/src/lib/stats';
import type { ResetsPayload } from '@/src/lib/types';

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
  const [now] = useState<Date>(() => new Date());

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

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const resetsRes = await fetch('/data/resets.json');
      if (!resetsRes.ok) {
        throw new Error(`HTTP ${resetsRes.status}`);
      }
      const resetsJson = (await resetsRes.json()) as ResetsPayload;
      if (!resetsJson || !Array.isArray(resetsJson.data)) {
        throw new Error('Malformed resets.json payload');
      }
      setResetsData(resetsJson);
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
              onClick={() => void loadData()}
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

            {/* Supporting Cast 1: Collected 10-color Power Moons */}
            <MoonCollection
              allItems={moonAssignment.newestFirst}
              resetItems={moonAssignment.resetsNewestFirst}
              locale={locale}
              onSelect={setSelectedItem}
            />

            {/* Supporting Cast 2: Whisper-quiet Flight Log & Footer */}
            <OdysseyLog stats={stats} meta={resetsData.meta} locale={locale} />
          </>
        )}
      </main>

      <MoonDetailModal
        item={selectedItem}
        locale={locale}
        isDark={isDark}
        onClose={() => setSelectedItem(null)}
      />
    </div>
  );
}
