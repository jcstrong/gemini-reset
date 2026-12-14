import { ArrowUpRight } from 'lucide-react';
import { getDictionary, type Locale } from '@/src/lib/i18n';

interface FooterProps {
  locale: Locale;
}

export function Footer({ locale }: FooterProps) {
  const t = getDictionary(locale);

  return (
    <footer className="border-t border-zinc-200 dark:border-zinc-800/90 mt-16">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between text-xs text-zinc-500 dark:text-zinc-400">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <span className="font-semibold text-zinc-900 dark:text-zinc-100">
            {t.brand}
          </span>
          <span aria-hidden="true">·</span>
          <a
            href="https://github.com/jcstrong/gemini-reset"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 hover:text-zinc-950 dark:hover:text-zinc-100 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-sm"
          >
            <span>{t.footer.github}</span>
            <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
          </a>
        </div>

        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <span>{t.footer.builtWith}</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums">{t.footer.copyright}</span>
        </div>
      </div>
    </footer>
  );
}
