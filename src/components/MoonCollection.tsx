import { useEffect, useState } from 'react';
import { ChevronDown, Sparkles } from 'lucide-react';
import { formatShortDate, getDictionary, type Locale } from '@/src/lib/i18n';
import { getMoonThumbnails } from '@/src/lib/moonThumbnails';
import { ALL_MOON_VARIANTS, type DecoratedResetEvent, type MoonVariantId } from '@/src/lib/moons';
import { isPaidOnlyScope } from '@/src/lib/stats';

interface MoonCollectionProps {
  allItems: DecoratedResetEvent[];
  resetItems: DecoratedResetEvent[];
  locale: Locale;
  onSelect: (item: DecoratedResetEvent) => void;
}

export function MoonCollection({
  allItems,
  resetItems,
  locale,
  onSelect,
}: MoonCollectionProps) {
  const t = getDictionary(locale);
  const [expanded, setExpanded] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [thumbnails, setThumbnails] = useState<Record<MoonVariantId, string> | null>(null);

  useEffect(() => {
    if (!expanded || thumbnails) return;
    const rendered = getMoonThumbnails();
    if (rendered) {
      setThumbnails(rendered);
    }
  }, [expanded, thumbnails]);

  const items = showAll ? allItems : resetItems;

  return (
    <section id="moons" className="mx-auto w-full max-w-5xl px-4 pt-5 pb-6 sm:px-6 sm:pt-6 sm:pb-8">
      <div className="rounded-3xl border p-5 sm:p-8 backdrop-blur-xl odyssey-card bg-white/80 border-white/80 text-slate-900 dark:bg-slate-950/60 dark:border-white/12 dark:text-sky-50">
        {/* Header & expand/collapse toggle */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
              {t.collection.heading}
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-sky-200/75">
              {t.collection.subheading(resetItems.length)}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
            aria-controls="moons-collection-panel"
            className="inline-flex shrink-0 self-start sm:self-center items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold transition cursor-pointer bg-slate-900/6 text-slate-700 hover:bg-slate-900/12 dark:bg-white/8 dark:text-sky-100 dark:hover:bg-white/14"
          >
            <span>
              {expanded ? t.collection.toggleClose : t.collection.toggleOpen(resetItems.length)}
            </span>
            <ChevronDown
              className={`h-3.5 w-3.5 transition-transform duration-200 ${
                expanded ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
          </button>
        </div>

        {/* Collapsible collection body */}
        {expanded && (
          <div
            id="moons-collection-panel"
            className="mt-5 border-t border-slate-900/10 pt-5 dark:border-white/10"
          >
            <div className="flex justify-start sm:justify-end">
              <div
                role="tablist"
                className="inline-flex rounded-full p-1 bg-slate-900/6 border border-slate-900/8 dark:bg-white/6 dark:border-white/10"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={!showAll}
                  onClick={() => setShowAll(false)}
                  className={`whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                    !showAll
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-sky-400/25 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-sky-200/70 dark:hover:text-white'
                  }`}
                >
                  {t.collection.filterResetsOnly(resetItems.length)}
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={showAll}
                  onClick={() => setShowAll(true)}
                  className={`whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-bold transition cursor-pointer ${
                    showAll
                      ? 'bg-white text-slate-900 shadow-sm dark:bg-sky-400/25 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-sky-200/70 dark:hover:text-white'
                  }`}
                >
                  {t.collection.filterAllEvents(allItems.length)}
                </button>
              </div>
            </div>

            {/* Field guide: every Power Moon variant rendered in 3D */}
            {thumbnails && (
              <div className="mt-5">
            <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-sky-200/60">
              {t.collection.galleryHeading}
            </h3>
            <ul className="mt-2 grid grid-cols-5 gap-1.5 sm:grid-cols-7 lg:grid-cols-13">
              {ALL_MOON_VARIANTS.map((spec) => {
                const copy = t.moons[spec.id];
                return (
                  <li
                    key={spec.id}
                    title={`${copy.name} · ${copy.kingdom}`}
                    className="group flex flex-col items-center rounded-xl px-1 py-1.5 transition hover:bg-slate-900/5 dark:hover:bg-white/5"
                  >
                    <img
                      src={thumbnails[spec.id]}
                      alt={copy.name}
                      className="aspect-square w-full max-w-14 object-contain motion-safe:transition-transform duration-300 motion-safe:group-hover:scale-110 motion-safe:group-hover:-rotate-6"
                      style={{ filter: `drop-shadow(0 2px 2px #1323432b) drop-shadow(0 0 4px ${spec.baseHex}44)` }}
                    />
                    <span className="mt-0.5 w-full truncate text-center text-[10px] font-semibold text-slate-600 dark:text-sky-100/75">
                      {copy.kingdom}
                    </span>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {/* Grid of collectible Odyssey Power Moons */}
        <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item) => {
            const { event, moon, resetNumber } = item;
            const dateLabel = formatShortDate(event.announced_at, locale);
            const firstLine = event.text.split('\n').find((l) => l.trim().length > 0) ?? event.text;
            const paidOnly = isPaidOnlyScope(event.scope);

            if (moon && resetNumber !== null) {
              const moonCopy = t.moons[moon.id];
              const thumb = thumbnails?.[moon.id];

              return (
                <button
                  key={event.id}
                  type="button"
                  onClick={() => onSelect(item)}
                  aria-label={t.collection.openDetailAria(
                    `${t.collection.moonNumber(resetNumber)} ${moonCopy.name} ${dateLabel}`
                  )}
                  className="group relative flex items-center gap-3.5 rounded-2xl border p-3.5 text-left transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.99] cursor-pointer bg-white/80 border-slate-200/80 hover:bg-white hover:shadow-lg dark:bg-white/[0.04] dark:border-white/10 dark:hover:bg-white/[0.08] dark:hover:border-white/20"
                >
                  {/* Genuine 3D-rendered Odyssey Power Moon badge */}
                  <div className="relative flex h-16 w-16 shrink-0 items-center justify-center">
                    <div
                      aria-hidden="true"
                      className="absolute inset-1 rounded-full opacity-25 blur-md transition-opacity duration-200 group-hover:opacity-50"
                      style={{ backgroundColor: moon.baseHex }}
                    />
                    {thumb ? (
                      <img
                        src={thumb}
                        alt=""
                        aria-hidden="true"
                        className="relative h-16 w-16 object-contain transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6"
                      />
                    ) : (
                      <span
                        aria-hidden="true"
                        className="relative h-10 w-10 rounded-full shadow-inner"
                        style={{
                          background: `radial-gradient(circle at 35% 30%, ${moon.tintHex}, ${moon.baseHex} 60%, ${moon.accentHex})`,
                        }}
                      />
                    )}
                  </div>

                  {/* Metadata */}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-display text-xs font-bold">
                        <span
                          className="rounded-md px-1.5 py-0.5 font-mono text-[11px]"
                          style={{
                            backgroundColor: `${moon.baseHex}24`,
                            color: moon.accentHex,
                          }}
                        >
                          <span className="dark:hidden">{t.collection.moonNumber(resetNumber)}</span>
                          <span className="hidden dark:inline" style={{ color: moon.glowHex }}>
                            {t.collection.moonNumber(resetNumber)}
                          </span>
                        </span>
                        <span className="truncate text-slate-800 dark:text-sky-50">
                          {moonCopy.name}
                        </span>
                      </span>

                      <span className="shrink-0 font-mono text-[11px] font-semibold text-slate-500 dark:text-sky-200/65">
                        {event.days_after_previous !== null &&
                        event.days_after_previous !== undefined
                          ? t.collection.gapShort(Number(event.days_after_previous.toFixed(1)))
                          : t.collection.firstResetTag}
                      </span>
                    </div>

                    <div className="mt-1 flex items-center gap-2 text-xs text-slate-500 dark:text-sky-200/70">
                      <time dateTime={event.announced_at}>{dateLabel}</time>
                      <span className="opacity-40">·</span>
                      <span>{paidOnly ? t.collection.scopePaid : t.collection.scopeEveryone}</span>
                    </div>

                    <p className="mt-1.5 line-clamp-1 text-xs text-slate-700/90 dark:text-sky-100/80">
                      {firstLine}
                    </p>
                  </div>
                </button>
              );
            }

            // Policy / Limit change item (distinct Regional Coin style — never confused with Power Moon)
            return (
              <button
                key={event.id}
                type="button"
                onClick={() => onSelect(item)}
                aria-label={t.collection.openDetailAria(`${t.collection.policyBadge} ${dateLabel}`)}
                className="group relative flex items-center gap-3.5 rounded-2xl border border-dashed p-3.5 text-left transition-all duration-200 hover:-translate-y-0.5 cursor-pointer bg-purple-50/60 border-purple-300/60 hover:bg-purple-50 dark:bg-purple-500/[0.07] dark:border-purple-300/20 dark:hover:bg-purple-500/[0.12]"
              >
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-purple-500/15 text-purple-600 dark:bg-purple-400/20 dark:text-purple-200">
                  <Sparkles className="h-6 w-6" aria-hidden="true" />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center rounded-full bg-purple-500/15 px-2 py-0.5 text-[11px] font-bold text-purple-700 dark:bg-purple-400/20 dark:text-purple-200">
                      {t.collection.policyBadge}
                    </span>
                    <time
                      dateTime={event.announced_at}
                      className="shrink-0 text-xs text-slate-500 dark:text-sky-200/65"
                    >
                      {dateLabel}
                    </time>
                  </div>
                  <p className="mt-1.5 line-clamp-2 text-xs text-slate-700/90 dark:text-sky-100/80">
                    {firstLine}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
          </div>
        )}
      </div>
    </section>
  );
}
