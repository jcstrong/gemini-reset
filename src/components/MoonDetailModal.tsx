import { useEffect } from 'react';
import { ExternalLink, Sparkles, X } from 'lucide-react';
import { PowerMoonCanvas } from './PowerMoonCanvas';
import { formatDateTime, getDictionary, type Locale } from '@/src/lib/i18n';
import type { DecoratedResetEvent } from '@/src/lib/moons';

interface MoonDetailModalProps {
  item: DecoratedResetEvent | null;
  locale: Locale;
  isDark: boolean;
  onClose: () => void;
}

export function MoonDetailModal({ item, locale, isDark, onClose }: MoonDetailModalProps) {
  const t = getDictionary(locale);

  useEffect(() => {
    if (!item) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', handleKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [item, onClose]);

  if (!item) return null;

  const { event, moon, resetNumber } = item;
  const moonCopy = moon ? t.moons[moon.id] : null;

  const verificationLabel =
    event.verification === 'curated'
      ? t.modal.verificationCurated
      : event.verification === 'reviewed'
        ? t.modal.verificationReviewed
        : t.modal.verificationProvisional;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="moon-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-slate-950/65 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Modal Panel */}
      <div className="relative z-10 max-h-[90svh] w-full max-w-2xl overflow-y-auto rounded-3xl border p-5 sm:p-7 odyssey-card bg-white/95 border-white text-slate-900 dark:bg-[#0d193d]/95 dark:border-white/15 dark:text-sky-50 animate-ribbon-pop">
        <button
          type="button"
          onClick={onClose}
          aria-label={t.modal.closeAria}
          className="absolute right-4 top-4 inline-flex h-9 w-9 items-center justify-center rounded-full transition hover:scale-105 active:scale-95 cursor-pointer bg-slate-900/8 text-slate-700 hover:bg-slate-900/15 dark:bg-white/10 dark:text-sky-100 dark:hover:bg-white/20"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-[200px_1fr] sm:items-center">
          {/* Left: Live interactive 3D rotating moon (or policy coin) */}
          <div className="flex flex-col items-center justify-center">
            {moon && moonCopy ? (
              <>
                <div
                  className="w-full max-w-[220px]"
                  style={{ background: `radial-gradient(ellipse closest-side, ${moon.glowHex}66, ${moon.baseHex}18 72%, transparent)` }}
                >
                  <PowerMoonCanvas
                    spec={moon}
                    isDark={isDark}
                    compact
                    ariaLabel={moonCopy.name}
                    className="aspect-square w-full"
                  />
                </div>
                <span className="-mt-2 text-[11px] font-medium text-slate-500 dark:text-sky-200/60">
                  {t.modal.dragHint}
                </span>
              </>
            ) : (
              <div className="flex h-36 w-36 items-center justify-center rounded-3xl bg-purple-500/15 text-purple-600 dark:bg-purple-400/20 dark:text-purple-200">
                <Sparkles className="h-14 w-14" aria-hidden="true" />
              </div>
            )}
          </div>

          {/* Right: Title & key facts */}
          <div className="space-y-3 pr-6 sm:pr-0">
            <div>
              {moon && moonCopy && (
                <p
                  className="font-display text-xs font-bold uppercase tracking-wider"
                  style={{ color: isDark ? moon.glowHex : moon.accentHex }}
                >
                  {moonCopy.kingdom}
                </p>
              )}
              <h3
                id="moon-modal-title"
                className="font-display text-xl sm:text-2xl font-bold tracking-tight"
              >
                {moon && resetNumber !== null && moonCopy
                  ? t.modal.resetTitle(resetNumber, moonCopy.name)
                  : t.modal.policyTitle}
              </h3>
            </div>

            <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
              <div>
                <dt className="text-slate-500 dark:text-sky-200/60">{t.modal.announcedAt}</dt>
                <dd className="mt-0.5 font-semibold text-slate-800 dark:text-sky-50">
                  {formatDateTime(event.announced_at, locale)}
                </dd>
              </div>

              {moon && (
                <div>
                  <dt className="text-slate-500 dark:text-sky-200/60">{t.modal.gapAfterPrev}</dt>
                  <dd className="mt-0.5 font-semibold text-slate-800 dark:text-sky-50">
                    {event.days_after_previous !== null && event.days_after_previous !== undefined
                      ? t.modal.daysCount(Number(event.days_after_previous.toFixed(1)))
                      : t.modal.noGapFirst}
                  </dd>
                </div>
              )}

              <div>
                <dt className="text-slate-500 dark:text-sky-200/60">{t.modal.scope}</dt>
                <dd className="mt-0.5 font-semibold text-slate-800 dark:text-sky-50">
                  {event.scope}
                </dd>
              </div>

              <div>
                <dt className="text-slate-500 dark:text-sky-200/60">{t.modal.verification}</dt>
                <dd className="mt-0.5 font-semibold text-slate-800 dark:text-sky-50">
                  {verificationLabel}
                </dd>
              </div>
            </dl>
          </div>
        </div>

        {/* Full official announcement post */}
        <div className="mt-5 rounded-2xl border p-4 bg-slate-50/90 border-slate-200/80 dark:bg-white/[0.04] dark:border-white/10">
          <div className="mb-2 flex items-center justify-between text-xs font-semibold text-slate-500 dark:text-sky-200/70">
            <span>@{event.source.author}</span>
            <a
              href={event.source.url}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-bold text-sky-600 hover:underline dark:text-sky-300"
            >
              <span>{t.modal.viewOriginalPost}</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
          <p className="whitespace-pre-line text-sm leading-relaxed text-slate-800 dark:text-sky-50/95">
            {event.text}
          </p>
        </div>

        {/* Related echo/follow-up posts */}
        {event.related && event.related.length > 0 && (
          <div className="mt-4">
            <p className="text-xs font-bold text-slate-500 dark:text-sky-200/65">
              {t.modal.relatedPosts}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {event.related.map((rel) => (
                <a
                  key={rel.id}
                  href={rel.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition hover:scale-[1.02] bg-white border-slate-200 text-slate-700 hover:text-sky-600 dark:bg-white/5 dark:border-white/10 dark:text-sky-100 dark:hover:text-sky-300"
                >
                  <span>@{rel.author}</span>
                  <span className="opacity-50">({rel.role})</span>
                  <ExternalLink className="h-3 w-3 opacity-70" aria-hidden="true" />
                </a>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
