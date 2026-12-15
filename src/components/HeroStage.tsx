import { useRef, useState } from 'react';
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
const WANT_RESET_STORAGE_KEY = 'gemini-reset-want-votes';

function getInitialVoteCount(): number {
  try {
    const raw = localStorage.getItem(WANT_RESET_STORAGE_KEY);
    if (raw) {
      const parsed = Number.parseInt(raw, 10);
      if (Number.isFinite(parsed) && parsed >= 0) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return 0;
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

  // Interactive "I want reset" voter counter
  const [voteCount, setVoteCount] = useState<number>(getInitialVoteCount);
  const [votePops, setVotePops] = useState<Array<{ id: number; offsetX: number }>>([]);
  const nextPopIdRef = useRef(1);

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
    setVoteCount((prev) => {
      const next = prev + 1;
      try {
        localStorage.setItem(WANT_RESET_STORAGE_KEY, String(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
    const id = nextPopIdRef.current++;
    const offsetX = Math.round((Math.random() - 0.5) * 36);
    setVotePops((prev) => [...prev.slice(-11), { id, offsetX }]);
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

        {/* Interactive "I want reset" voter button */}
        <div className="relative mt-4 inline-flex">
          <button
            type="button"
            onClick={handleWantResetVote}
            aria-label={t.hero.wantResetAria(voteCount)}
            className="group inline-flex items-center gap-2 rounded-full px-4 py-1.5 font-display text-xs sm:text-sm font-bold tracking-wide transition-all duration-150 hover:scale-[1.04] active:scale-95 cursor-pointer odyssey-pill border bg-gradient-to-r from-amber-400 via-yellow-400 to-orange-400 text-amber-950 border-amber-200/80 shadow-md hover:shadow-lg dark:from-amber-400/95 dark:via-yellow-400/95 dark:to-orange-400/95 dark:border-amber-200/50"
          >
            <Flame
              className="h-3.5 w-3.5 text-orange-700 transition-transform duration-150 group-hover:scale-110 group-active:scale-125"
              aria-hidden="true"
            />
            <span>{t.hero.wantResetButton}</span>
            <span className="rounded-full bg-amber-950/15 px-2 py-0.5 font-mono text-xs font-extrabold tabular-nums text-amber-950">
              {voteCount.toLocaleString()}
            </span>
          </button>

          {votePops.map((pop) => (
            <span
              key={pop.id}
              aria-hidden="true"
              onAnimationEnd={() =>
                setVotePops((prev) => prev.filter((item) => item.id !== pop.id))
              }
              style={{ left: `calc(50% + ${pop.offsetX}px)` }}
              className="pointer-events-none absolute -top-2 font-mono text-xs font-extrabold text-amber-600 dark:text-amber-300 animate-vote-pop select-none"
            >
              +1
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
