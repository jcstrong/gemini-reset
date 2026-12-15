import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { ChevronDown, Flame, RefreshCw, Sparkles, Undo2 } from 'lucide-react';
import { PowerMoonCanvas } from './PowerMoonCanvas';
import { formatDateTime, formatShortDate, getDictionary, type Locale } from '@/src/lib/i18n';
import {
  ALL_MOON_VARIANTS,
  GHOST_CRYSTAL_MOON,
  ODYSSEY_MOON_PALETTE,
  type DecoratedResetEvent,
  type OdysseyMoonSpec,
} from '@/src/lib/moons';
import type { ComputedStats } from '@/src/lib/types';

/** Preview cycles the 10 Kingdom colors, then the Multi Moon and the Power Star */
const PREVIEW_VARIANTS = ALL_MOON_VARIANTS.filter((m) => m.kind !== 'ghost');
// The vote total is shared by every browser via the /api/votes Pages Function
// (functions/api/votes.ts, backed by D1). localStorage only caches the best
// known total for first paint, and keeps counting locally when the API is
// unreachable — the behaviour the site had before the global counter existed.
const WANT_RESET_CACHE_KEY = 'gemini-reset-want-votes';
const VOTES_API_URL = '/api/votes';

function readCachedVotes(): number {
  try {
    const raw = localStorage.getItem(WANT_RESET_CACHE_KEY);
    if (raw) {
      const parsed = Number.parseInt(raw, 10);
      if (Number.isFinite(parsed) && parsed >= 0) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return 0;
}

function cacheVotes(count: number): void {
  try {
    localStorage.setItem(WANT_RESET_CACHE_KEY, String(count));
  } catch {
    // ignore storage errors
  }
}

interface HeroStageProps {
  stats: ComputedStats;
  locale: Locale;
  isDark: boolean;
  lastResetDecorated: DecoratedResetEvent | null;
  nextMoon: OdysseyMoonSpec;
}

export function HeroStage({
  stats,
  locale,
  isDark,
  lastResetDecorated,
  nextMoon,
}: HeroStageProps) {
  const t = getDictionary(locale);

  // Optional playful preview when live status is "not reset today"
  const [previewActive, setPreviewActive] = useState(false);
  const [previewColorIndex, setPreviewColorIndex] = useState(nextMoon.order >= 0 ? nextMoon.order : 0);

  // Interactive "I want reset" voter counter — global, shared across browsers.
  // null means "not synced yet and nothing cached"; rendered as an ellipsis.
  const [voteCount, setVoteCount] = useState<number | null>(() => {
    const cached = readCachedVotes();
    return cached > 0 ? cached : null;
  });
  const [votePops, setVotePops] = useState<
    Array<{ id: number; offsetX: number; rotate: number }>
  >([]);
  const [voteRingId, setVoteRingId] = useState<number>(0);
  const nextPopIdRef = useRef(1);
  // Serializes vote POSTs so concurrent clicks resolve in order and an
  // out-of-order response can never regress the displayed total.
  const voteChainRef = useRef<Promise<void>>(Promise.resolve());

  // Sync the global total on load. The localStorage cache answers instantly;
  // the server is authoritative and overwrites it when it responds.
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch(VOTES_API_URL);
        if (!res.ok) throw new Error(`votes API ${res.status}`);
        const data = (await res.json()) as { count?: unknown };
        const count = typeof data.count === 'number' && data.count >= 0 ? data.count : null;
        if (cancelled || count === null) return;
        setVoteCount((prev) => (prev === null ? count : Math.max(prev, count)));
        cacheVotes(count);
      } catch {
        // API unreachable (dev server without wrangler, or the D1 binding not
        // configured yet): fall back to the cached per-browser count.
        if (!cancelled) setVoteCount((prev) => prev ?? readCachedVotes());
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const isRealResetToday = stats.resetLandedTodayUtc;
  const isShowingResetState = isRealResetToday || previewActive;

  const activeMoonSpec: OdysseyMoonSpec = isRealResetToday
    ? (lastResetDecorated?.moon ?? ODYSSEY_MOON_PALETTE[0])
    : previewActive
      ? PREVIEW_VARIANTS[previewColorIndex % PREVIEW_VARIANTS.length]
      : GHOST_CRYSTAL_MOON;

  const activeMoonCopy = t.moons[activeMoonSpec.id];
  const lastMoonCopy = lastResetDecorated?.moon
    ? t.moons[lastResetDecorated.moon.id]
    : t.moons.yellow;

  const displayedDays = isShowingResetState ? 0 : stats.daysSinceLast;

  const moodLine = (() => {
    if (isShowingResetState) return t.hero.resetTodayCaption;
    if (stats.daysSinceLast <= 3) return t.hero.waitMoodFresh;
    if (stats.daysSinceLast <= 9) return t.hero.waitMoodNormal;
    if (stats.daysSinceLast <= 19) return t.hero.waitMoodThirsty;
    return t.hero.waitMoodDrought;
  })();

  const handleTogglePreview = () => {
    if (!previewActive) {
      setPreviewColorIndex(nextMoon.order >= 0 ? nextMoon.order : 0);
      setPreviewActive(true);
    } else {
      setPreviewActive(false);
    }
  };

  const handleNextPreviewColor = () => {
    setPreviewColorIndex((prev) => (prev + 1) % PREVIEW_VARIANTS.length);
  };

  const handleWantResetVote = () => {
    // Optimistic: the badge bumps immediately, then the server's authoritative
    // total replaces it.
    setVoteCount((prev) => (prev ?? 0) + 1);
    const id = nextPopIdRef.current++;
    const offsetX = Math.round((Math.random() - 0.5) * 64);
    const rotate = Math.round((Math.random() - 0.5) * 20);
    setVotePops((prev) => [...prev.slice(-11), { id, offsetX, rotate }]);
    setVoteRingId(id);

    // Count on the shared server (+1 from every browser). If the API is
    // unreachable the optimistic count stays on screen and the cache keeps
    // advancing, so the per-browser fallback behaviour is preserved.
    voteChainRef.current = voteChainRef.current.then(async () => {
      try {
        const res = await fetch(VOTES_API_URL, { method: 'POST' });
        if (!res.ok) throw new Error(`votes API ${res.status}`);
        const data = (await res.json()) as { count?: unknown };
        const count = typeof data.count === 'number' && data.count > 0 ? data.count : null;
        if (count !== null) {
          setVoteCount((prev) => (prev === null ? count : Math.max(prev, count)));
          cacheVotes(count);
        }
      } catch {
        cacheVotes(readCachedVotes() + 1);
      }
    });
  };

  const todayResetEvent = stats.todayResets[stats.todayResets.length - 1] ?? stats.lastReset;

  return (
    <section
      id="top"
      className="relative mx-auto flex min-h-[calc(100svh-4.5rem)] w-full max-w-4xl flex-col items-center justify-between px-4 pt-2 pb-6 sm:px-6 sm:pt-4 sm:pb-8"
    >
      {/* Top verdict banner — Answer #1: Did it reset today? */}
      <div className="flex flex-col items-center gap-2 text-center animate-ribbon-pop">
        <div
          className={`inline-flex items-center gap-2.5 rounded-full px-5 py-2 font-display text-sm sm:text-base font-bold tracking-wide odyssey-pill border transition-all duration-300 ${
            isShowingResetState
              ? 'border-white/60 text-white shadow-lg'
              : 'bg-white/85 text-slate-900 border-white/80 dark:bg-sky-950/65 dark:text-sky-100 dark:border-sky-300/30 backdrop-blur-md'
          }`}
          style={
            isShowingResetState
              ? {
                  background: `linear-gradient(135deg, ${activeMoonSpec.baseHex}, ${activeMoonSpec.accentHex})`,
                  boxShadow: `0 10px 28px -6px ${activeMoonSpec.baseHex}99`,
                }
              : undefined
          }
        >
          <span
            aria-hidden="true"
            className="h-2.5 w-2.5 rounded-full"
            style={{
              backgroundColor: isShowingResetState ? '#ffffff' : GHOST_CRYSTAL_MOON.baseHex,
              boxShadow: isShowingResetState
                ? '0 0 10px #ffffff'
                : `0 0 10px ${GHOST_CRYSTAL_MOON.glowHex}`,
            }}
          />
          <span>
            {isRealResetToday
              ? t.hero.statusYes
              : previewActive
                ? t.hero.statusPreview
                : t.hero.statusNo}
          </span>
          <span
            className={`rounded-full px-2 py-0.5 font-mono text-[11px] font-semibold ${
              isShowingResetState
                ? 'bg-black/20 text-white/95'
                : 'bg-sky-500/15 text-sky-800 dark:bg-sky-300/15 dark:text-sky-200'
            }`}
          >
            {t.hero.utcToday(stats.todayUtcDate)}
          </span>
        </div>
      </div>

      {/* Centerpiece: Interactive 3D Super Mario Odyssey Power Moon */}
      <div className="relative my-1 flex w-full flex-col items-center">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 mx-auto h-[270px] max-w-[400px] sm:h-[340px] sm:max-w-[490px]"
          style={{
            background: `radial-gradient(ellipse closest-side, ${activeMoonSpec.glowHex}54, ${activeMoonSpec.baseHex}20 58%, transparent), radial-gradient(ellipse 24% 3% at 50% 93%, ${activeMoonSpec.accentHex}50, transparent)`,
          }}
        />
        <PowerMoonCanvas
          spec={activeMoonSpec}
          isDark={isDark}
          celebrate={isShowingResetState}
          ariaLabel={
            isShowingResetState
              ? t.hero.canvasAriaReset(activeMoonCopy.name)
              : t.hero.canvasAriaNoReset
          }
          className="h-[270px] w-full max-w-[400px] sm:h-[340px] sm:max-w-[490px]"
        />

        {/* Moon variant pill + tiny interaction cue */}
        <div className="relative -mt-3 flex flex-wrap items-center justify-center gap-2">
          <span
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold backdrop-blur-md border bg-white/75 text-slate-800 border-white/70 dark:bg-slate-900/55 dark:text-sky-100 dark:border-white/15"
          >
            <span
              aria-hidden="true"
              className="h-2.5 w-2.5 rounded-full"
              style={{
                backgroundColor: activeMoonSpec.baseHex,
                opacity: activeMoonSpec.isGhost ? 0.7 : 1,
                boxShadow: `0 0 8px ${activeMoonSpec.glowHex}`,
              }}
            />
            <span>{activeMoonCopy.name}</span>
            <span className="opacity-50">·</span>
            <span className="opacity-80">{activeMoonCopy.kingdom}</span>
          </span>
        </div>
      </div>

      {/* Answer #2: Giant "Days Since Last Reset" Number + Single Context Line */}
      <div className="flex flex-col items-center text-center">
        <div className="flex items-baseline justify-center gap-2 sm:gap-3">
          <span
            className="font-display text-7xl sm:text-8xl md:text-[6.25rem] font-bold leading-none tracking-tight tabular-nums"
            style={{
              color: isShowingResetState
                ? isDark
                  ? activeMoonSpec.glowHex
                  : activeMoonSpec.accentHex
                : isDark
                  ? '#f5faff'
                  : '#0c2348',
              textShadow: isDark
                ? `0 6px 32px ${activeMoonSpec.baseHex}55`
                : '0 4px 18px rgba(255, 255, 255, 0.75)',
            }}
          >
            {displayedDays}
          </span>
          <span className="font-display text-2xl sm:text-3xl font-bold text-slate-800/85 dark:text-sky-100/90">
            {t.hero.daysUnit(displayedDays)}
          </span>
        </div>

        <p className="mt-1.5 font-display text-base sm:text-lg font-semibold text-slate-800/90 dark:text-sky-100/90">
          {t.hero.sinceLastReset}
        </p>

        {/* Single emotional/context line — no competing cards */}
        <p className="mt-2 max-w-xl text-sm sm:text-[15px] font-medium text-slate-700/90 dark:text-sky-200/80">
          {moodLine}
        </p>

        <p className="mt-1.5 max-w-xl text-xs sm:text-sm text-slate-700/75 dark:text-sky-200/65">
          {isRealResetToday && todayResetEvent
            ? t.hero.todayResetLine(
                todayResetEvent.source.author,
                formatDateTime(todayResetEvent.announced_at, locale)
              )
            : stats.lastReset
              ? t.hero.lastResetLine(
                  formatShortDate(stats.lastReset.announced_at, locale),
                  lastMoonCopy.name,
                  stats.currentWaitPercentile
                )
              : null}
        </p>

        {/* Subtle interactive row: spin hint + preview reset moon */}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-xs">
          <span className="text-slate-700/65 dark:text-sky-200/55">{t.hero.interactHint}</span>

          {!isRealResetToday && (
            <>
              <span className="text-slate-500/40 dark:text-sky-200/30">·</span>
              <button
                type="button"
                onClick={handleTogglePreview}
                className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-semibold transition hover:scale-[1.03] active:scale-95 cursor-pointer bg-white/75 text-slate-800 border border-white/75 hover:bg-white dark:bg-white/10 dark:text-amber-200 dark:border-white/15 dark:hover:bg-white/15"
              >
                {previewActive ? (
                  <>
                    <Undo2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t.hero.exitPreviewButton}</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-3.5 w-3.5 text-amber-500 dark:text-amber-300" aria-hidden="true" />
                    <span>{t.hero.previewButton}</span>
                  </>
                )}
              </button>

              {previewActive && (
                <button
                  type="button"
                  onClick={handleNextPreviewColor}
                  className="inline-flex items-center gap-1 rounded-full px-3 py-1 font-semibold transition hover:scale-[1.03] active:scale-95 cursor-pointer bg-white/75 text-slate-800 border border-white/75 hover:bg-white dark:bg-white/10 dark:text-sky-100 dark:border-white/15 dark:hover:bg-white/15"
                >
                  <RefreshCw className="h-3 w-3" aria-hidden="true" />
                  <span>{t.hero.cyclePreviewColor}</span>
                </button>
              )}
            </>
          )}
        </div>

        {/* Interactive "I want reset" tactile 3D arcade button */}
        <div className="relative mt-5 mb-1.5 inline-flex items-center justify-center">
          {/* Warm ambient halo behind button */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -inset-2 rounded-full bg-gradient-to-r from-amber-400/45 via-yellow-300/50 to-orange-400/45 blur-xl opacity-65 transition-opacity duration-300 dark:opacity-55"
          />

          {/* Expanding golden pulse ring on each click */}
          {voteRingId > 0 && (
            <span
              key={voteRingId}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 rounded-full border-2 border-amber-300/90 animate-vote-ring"
            />
          )}

          <button
            type="button"
            onClick={handleWantResetVote}
            aria-label={t.hero.wantResetAria(voteCount ?? 0)}
            className="want-reset-btn group relative inline-flex items-center gap-2.5 overflow-hidden rounded-full px-6 py-2.5 sm:px-7 sm:py-3 font-display text-sm sm:text-base font-bold tracking-wide text-amber-950 transition-all duration-150 cursor-pointer select-none focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-amber-300/80"
          >
            {/* Periodic glossy light sheen */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/65 to-transparent animate-btn-sheen"
            />

            {/* Top inner highlight glaze */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-3 top-0.5 h-1/2 rounded-full bg-gradient-to-b from-white/55 to-transparent"
            />

            <span className="relative flex h-6 w-6 items-center justify-center rounded-full bg-orange-600/18 ring-1 ring-inset ring-orange-800/15 transition-transform duration-150 group-hover:scale-110 group-hover:-rotate-6 group-active:scale-125">
              <Flame
                className="h-3.5 w-3.5 fill-orange-600 text-orange-700"
                aria-hidden="true"
              />
            </span>

            <span className="relative drop-shadow-[0_1px_0_rgba(255,255,255,0.55)]">
              {t.hero.wantResetButton}
            </span>

            <span
              key={voteCount ?? 'unsynced'}
              className={`relative rounded-full bg-amber-950/16 px-2.5 py-0.5 font-mono text-xs sm:text-sm font-extrabold tabular-nums text-amber-950 ring-1 ring-inset ring-amber-950/15 shadow-[inset_0_1px_2px_rgba(120,45,0,0.18)] ${
                voteRingId > 0 ? 'animate-count-bump' : ''
              }`}
            >
              {voteCount === null ? '…' : voteCount.toLocaleString()}
            </span>
          </button>

          {votePops.map((pop) => (
            <span
              key={pop.id}
              aria-hidden="true"
              onAnimationEnd={() =>
                setVotePops((prev) => prev.filter((item) => item.id !== pop.id))
              }
              style={
                {
                  left: `calc(50% + ${pop.offsetX}px)`,
                  '--pop-rot': `${pop.rotate}deg`,
                } as CSSProperties
              }
              className="pointer-events-none absolute -top-2 inline-flex items-center gap-0.5 font-mono text-sm font-extrabold text-amber-500 drop-shadow-[0_2px_6px_rgba(245,158,11,0.55)] dark:text-amber-300 animate-vote-pop select-none"
            >
              <span>+1</span>
              <span className="text-[10px] text-yellow-400 dark:text-yellow-200">✦</span>
            </span>
          ))}
        </div>
      </div>

      {/* Gentle scroll cue to Moon Collection */}
      <a
        href="#moons"
        className="mt-5 inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold tracking-wide transition hover:translate-y-0.5 backdrop-blur-md bg-white/70 text-slate-800 border border-white/75 dark:bg-slate-900/50 dark:text-sky-100 dark:border-white/15"
      >
        <span>{t.hero.scrollToMoons(stats.totalResets)}</span>
        <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
      </a>
    </section>
  );
}
