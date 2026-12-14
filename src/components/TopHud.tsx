import { Moon, Sun } from 'lucide-react';
import { getDictionary, type Locale } from '@/src/lib/i18n';

interface TopHudProps {
  locale: Locale;
  onToggleLocale: () => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  totalMoons: number | null;
}

export function TopHud({
  locale,
  onToggleLocale,
  theme,
  onToggleTheme,
  totalMoons,
}: TopHudProps) {
  const t = getDictionary(locale);
  const isDark = theme === 'dark';

  return (
    <header className="sticky top-0 z-30 w-full">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3.5 sm:px-6">
        {/* Left: Odyssey Brand + Moon Counter */}
        <a
          href="#top"
          className="group inline-flex items-center gap-2.5 rounded-full px-3.5 py-1.5 backdrop-blur-md transition-transform active:scale-95 odyssey-pill bg-white/80 text-slate-900 border border-white/70 dark:bg-slate-900/65 dark:text-white dark:border-white/15"
        >
          <span
            aria-hidden="true"
            className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-gradient-to-br from-amber-300 via-yellow-400 to-amber-500 shadow-inner"
          >
            <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 text-amber-950 fill-current">
              <path d="M9.6 4.4C15.4 2.7 21.1 6.9 21.3 13.1C21.5 18.8 16.7 22.8 11 22.1C7.9 21.7 5.5 19.7 4.3 17C8.2 17.9 11.8 15 12 11C12.2 8.2 11 5.9 9.6 4.4Z" />
              <circle cx="8.7" cy="4.2" r="1.9" />
              <circle cx="3.9" cy="16.3" r="1.9" />
            </svg>
          </span>
          <span className="font-display text-sm sm:text-base font-bold tracking-tight">
            {t.hud.brand}
          </span>
          {totalMoons !== null && (
            <span
              aria-label={t.hud.moonsCountLabel(totalMoons)}
              className="ml-0.5 inline-flex items-center rounded-full bg-amber-400/25 px-2 py-0.5 font-mono text-xs font-bold text-amber-800 dark:bg-amber-300/20 dark:text-amber-200"
            >
              ×{totalMoons}
            </span>
          )}
        </a>

        {/* Right: Language & Kingdom Day/Night Toggle */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleLocale}
            aria-label={t.hud.langToggleAria}
            className="inline-flex h-9 items-center justify-center rounded-full px-3.5 text-xs font-bold tracking-wide backdrop-blur-md transition hover:scale-[1.03] active:scale-95 cursor-pointer odyssey-pill bg-white/80 text-slate-900 border border-white/70 dark:bg-slate-900/65 dark:text-sky-100 dark:border-white/15"
          >
            {t.hud.langButton}
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? t.hud.switchToDay : t.hud.switchToNight}
            title={isDark ? t.hud.switchToDay : t.hud.switchToNight}
            className="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-bold backdrop-blur-md transition hover:scale-[1.03] active:scale-95 cursor-pointer odyssey-pill bg-white/80 text-slate-900 border border-white/70 dark:bg-slate-900/65 dark:text-amber-200 dark:border-white/15"
          >
            {isDark ? (
              <>
                <Sun className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                <span className="hidden sm:inline">{t.hud.dayName}</span>
              </>
            ) : (
              <>
                <Moon className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
                <span className="hidden sm:inline">{t.hud.nightName}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
