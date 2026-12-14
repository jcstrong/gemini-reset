import { useState } from 'react';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { getDictionary, type Locale } from '@/src/lib/i18n';
import { cn } from '@/src/lib/utils';

interface NavProps {
  locale: Locale;
  onToggleLocale: () => void;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
}

const NAV_ITEMS = [
  { id: 'status', key: 'status' },
  { id: 'history', key: 'history' },
  { id: 'odds', key: 'odds' },
  { id: 'gaps', key: 'gaps' },
  { id: 'feed', key: 'feed' },
  { id: 'faq', key: 'faq' },
  { id: 'data', key: 'data' },
] as const;

export function Nav({ locale, onToggleLocale, theme, onToggleTheme }: NavProps) {
  const t = getDictionary(locale);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-zinc-200/90 dark:border-zinc-800/90 bg-zinc-50/95 dark:bg-zinc-950/95 backdrop-blur-sm">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <a
          href="#status"
          className="inline-flex items-center gap-2.5 text-[15px] font-semibold tracking-tight text-zinc-950 dark:text-zinc-50 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-sm"
        >
          <span
            className="inline-flex h-5 w-5 items-center justify-center rounded-md gemini-gradient-bg shrink-0"
            aria-hidden="true"
          >
            <svg viewBox="0 0 16 16" className="h-3 w-3 text-white" fill="currentColor">
              <path d="M8 1.5L9.65 6.35L14.5 8L9.65 9.65L8 14.5L6.35 9.65L1.5 8L6.35 6.35L8 1.5Z" />
            </svg>
          </span>
          <span>{t.brand}</span>
        </a>

        <nav
          aria-label="Primary"
          className="hidden md:flex items-center gap-5 lg:gap-6 text-[13px] font-medium text-zinc-600 dark:text-zinc-400"
        >
          {NAV_ITEMS.map((item) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              className="py-1 whitespace-nowrap shrink-0 transition-colors hover:text-zinc-950 dark:hover:text-zinc-50 hover:underline underline-offset-4 decoration-zinc-400/60 dark:decoration-zinc-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-sm"
            >
              {t.nav[item.key]}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onToggleLocale}
            aria-label={t.nav.toggleLanguage}
            className={cn(
              'inline-flex h-9 items-center justify-center rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 px-2.5 text-xs font-medium text-zinc-700 dark:text-zinc-300 transition-colors hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-950 dark:hover:text-zinc-50 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500'
            )}
          >
            <span className={locale === 'en' ? 'font-semibold text-zinc-950 dark:text-zinc-50' : 'text-zinc-400 dark:text-zinc-500'}>
              EN
            </span>
            <span className="mx-1 text-zinc-300 dark:text-zinc-700" aria-hidden="true">
              /
            </span>
            <span className={locale === 'zh' ? 'font-semibold text-zinc-950 dark:text-zinc-50' : 'text-zinc-400 dark:text-zinc-500'}>
              中文
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? t.nav.toggleThemeLight : t.nav.toggleThemeDark}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 transition-colors hover:bg-zinc-100 dark:hover:bg-zinc-800 hover:text-zinc-950 dark:hover:text-zinc-50 shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? t.nav.closeMenu : t.nav.openMenu}
            aria-expanded={mobileOpen}
            className="inline-flex md:hidden h-9 w-9 items-center justify-center rounded-md border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 text-zinc-700 dark:text-zinc-300 transition-colors hover:bg-zinc-100 dark:hover:bg-zinc-800 shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            {mobileOpen ? (
              <X className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Menu className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-t border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950 px-4 py-3"
        >
          <div className="grid grid-cols-2 gap-1">
            {NAV_ITEMS.map((item) => (
              <a
                key={item.id}
                href={`#${item.id}`}
                onClick={() => setMobileOpen(false)}
                className="flex min-h-11 items-center rounded-md px-3 text-sm font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-900 hover:text-zinc-950 dark:hover:text-zinc-50"
              >
                {t.nav[item.key]}
              </a>
            ))}
          </div>
        </nav>
      )}
    </header>
  );
}
