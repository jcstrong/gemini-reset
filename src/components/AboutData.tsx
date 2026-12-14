import { ArrowUpRight } from 'lucide-react';
import { getDictionary, type Locale } from '@/src/lib/i18n';
import type { ResetsMeta, SummaryDefinitions } from '@/src/lib/types';

interface AboutDataProps {
  meta: ResetsMeta;
  definitions: SummaryDefinitions;
  locale: Locale;
}

const WATCHED_ACCOUNTS = [
  '_mohansolo',
  'kevinhou22',
  '_anshulr',
  'googleaidevs',
  'antigravity',
  'OfficialLoganK',
  'GeminiApp',
  'joshwoodward',
  'rodydavis',
] as const;

export function AboutData({ meta, definitions, locale }: AboutDataProps) {
  const t = getDictionary(locale);

  const definitionEntries: { key: keyof SummaryDefinitions; label: string; text: string }[] = [
    { key: 'reset', label: t.aboutData.defLabels.reset, text: definitions.reset },
    { key: 'banked', label: t.aboutData.defLabels.banked, text: definitions.banked },
    { key: 'partial', label: t.aboutData.defLabels.partial, text: definitions.partial },
    {
      key: 'limit_change',
      label: t.aboutData.defLabels.limit_change,
      text: definitions.limit_change,
    },
  ];

  return (
    <div data-testid="about-data" className="space-y-4">
      <div className="space-y-1">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-500 dark:text-zinc-400">
          {t.aboutData.eyebrow}
        </p>
        <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
          {t.aboutData.title}
        </h2>
      </div>

      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/75 p-5 sm:p-6 space-y-6">
        {/* Watched X accounts */}
        <div className="space-y-3">
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
              {t.aboutData.watchedAccountsTitle}
            </h3>
            <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400">
              {t.aboutData.watchedAccountsSubtitle}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {WATCHED_ACCOUNTS.map((handle) => (
              <a
                key={handle}
                href={`https://x.com/${handle}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/70 px-2.5 py-1.5 font-mono text-xs font-medium text-zinc-700 dark:text-zinc-300 transition-colors hover:border-blue-500/50 hover:text-blue-600 dark:hover:text-blue-400 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                <span>@{handle}</span>
                <ArrowUpRight className="h-3 w-3 opacity-60" aria-hidden="true" />
              </a>
            ))}
          </div>
        </div>

        {/* Definitions from summary.json */}
        <div className="border-t border-zinc-200 dark:border-zinc-800 pt-6 space-y-3">
          <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-100">
            {t.aboutData.definitionsTitle}
          </h3>

          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4">
            {definitionEntries.map((entry) => (
              <div key={entry.key} className="space-y-1">
                <dt className="text-xs font-semibold text-zinc-900 dark:text-zinc-100">
                  {entry.label}
                </dt>
                <dd className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                  {entry.text}
                </dd>
              </div>
            ))}
          </dl>
        </div>

        {/* Attribution, disclaimer, and snapshot */}
        <div className="border-t border-zinc-200 dark:border-zinc-800 pt-5 space-y-2.5 text-xs sm:text-sm text-zinc-600 dark:text-zinc-400">
          <p>
            {t.aboutData.attributionPrefix}{' '}
            <a
              href="https://gemini-resets.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-zinc-900 dark:text-zinc-100 underline decoration-zinc-400/70 underline-offset-4 hover:text-blue-600 dark:hover:text-blue-400"
            >
              {t.aboutData.attributionSource}
            </a>
            {t.aboutData.attributionMiddle}{' '}
            <a
              href="https://creativecommons.org/licenses/by/4.0/"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-zinc-900 dark:text-zinc-100 underline decoration-zinc-400/70 underline-offset-4 hover:text-blue-600 dark:hover:text-blue-400"
            >
              {t.aboutData.attributionLicense}
            </a>
            .
          </p>

          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            {t.aboutData.disclaimer}
          </p>

          <p className="font-mono text-xs tabular-nums text-zinc-500 dark:text-zinc-400">
            {t.aboutData.snapshotLabel}{' '}
            <span className="text-zinc-700 dark:text-zinc-300">{meta.generated_at}</span>
          </p>
        </div>
      </div>
    </div>
  );
}
