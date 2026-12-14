import { ArrowUpRight } from 'lucide-react';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/src/components/ui/accordion';
import {
  formatShortUtcDate,
  getDictionary,
  interpolate,
  type Locale,
} from '@/src/lib/i18n';
import type { ComputedStats } from '@/src/lib/types';

interface FaqProps {
  stats: ComputedStats;
  locale: Locale;
}

export function Faq({ stats, locale }: FaqProps) {
  const t = getDictionary(locale);

  const firstDateStr = stats.firstReset
    ? formatShortUtcDate(stats.firstReset.announced_at, locale)
    : 'May 2026';

  const vars = {
    totalResets: stats.totalResets,
    firstDate: firstDateStr,
    pace: stats.pacePerMonth.toFixed(1),
    meanGap: stats.meanGapDays.toFixed(1),
    medianGap: stats.medianGapDays.toFixed(1),
    longestGap: Math.round(stats.longestGapDays),
  };

  return (
    <div data-testid="faq-section" className="space-y-4">
      <div className="space-y-1">
        <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-500 dark:text-zinc-400">
          {t.faq.eyebrow}
        </p>
        <h2 className="text-xl sm:text-2xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
          {t.faq.title}
        </h2>
      </div>

      <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900/75 px-5 sm:px-6">
        <Accordion type="single" collapsible defaultValue="what-is-reset">
          {t.faq.items.map((item) => {
            const linkUrl = 'linkUrl' in item ? item.linkUrl : undefined;
            const linkLabel = 'linkLabel' in item ? item.linkLabel : undefined;

            return (
              <AccordionItem key={item.id} value={item.id}>
                <AccordionTrigger>{item.question}</AccordionTrigger>
                <AccordionContent>
                  <p>{interpolate(item.answer, vars)}</p>
                  {linkUrl && linkLabel && (
                    <a
                      href={linkUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-sm"
                    >
                      <span>{linkLabel}</span>
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </a>
                  )}
                </AccordionContent>
              </AccordionItem>
            );
          })}
        </Accordion>
      </div>
    </div>
  );
}
