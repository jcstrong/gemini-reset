import type { ResetEvent, ResetsPayload } from './types';

/**
 * Where the reset history comes from.
 *
 * The upstream tracker publishes exactly the payload shape we bundle as a fallback
 * (`access-control-allow-origin: *`, edge-cached for 5 minutes), so the page can read it
 * straight from the browser and stay current without a redeploy.
 */
export const UPSTREAM_RESETS_URL = 'https://gemini-resets.com/data/resets.json';
export const SNAPSHOT_RESETS_URL = '/data/resets.json';

/** Background refresh cadence. The upstream is cached 5 min at its edge, so polling faster buys nothing. */
export const POLL_INTERVAL_MS = 5 * 60 * 1000;
/** A tab returning to the foreground re-polls, but never more often than this. */
export const MIN_POLL_GAP_MS = 60 * 1000;
export const FETCH_TIMEOUT_MS = 8_000;

export type DataSource = 'upstream' | 'snapshot';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0;
}

function isResetEventLike(value: unknown): boolean {
  if (!isRecord(value)) return false;
  const source = value.source;
  return (
    isNonEmptyString(value.id) &&
    isNonEmptyString(value.kind) &&
    isNonEmptyString(value.announced_at) &&
    typeof value.text === 'string' &&
    isRecord(source) &&
    isNonEmptyString(source.author) &&
    isNonEmptyString(source.url)
  );
}

/** Type guard for the payload shape `App` relies on; also rejects upstream error pages. */
export function isResetsPayload(value: unknown): value is ResetsPayload {
  if (!isRecord(value)) return false;
  if (!Array.isArray(value.data) || value.data.length === 0) return false;
  if (!value.data.every(isResetEventLike)) return false;
  return isRecord(value.meta) && isNonEmptyString(value.meta.generated_at);
}

/** Newest `kind: "reset"` event by announcement time, independent of the array order. */
export function newestReset(payload: ResetsPayload): ResetEvent | null {
  let best: ResetEvent | null = null;
  let bestMs = Number.NEGATIVE_INFINITY;
  for (const event of payload.data) {
    if (event.kind !== 'reset') continue;
    const ms = Date.parse(event.announced_at);
    if (!Number.isFinite(ms) || ms <= bestMs) continue;
    bestMs = ms;
    best = event;
  }
  return best;
}

/**
 * Resets in `next` that were not in `previous`. Drives the "a reset just landed" notice
 * after a background refresh; never fires on the first load (`previous` is null).
 */
export function findNewResets(previous: ResetsPayload | null, next: ResetsPayload): ResetEvent[] {
  if (!previous) return [];
  const known = new Set(previous.data.map((event) => event.id));
  return next.data.filter((event) => event.kind === 'reset' && !known.has(event.id));
}

export interface FetchResetsOptions {
  timeoutMs?: number;
  cache?: RequestCache;
  fetchImpl?: typeof fetch;
}

/**
 * GET + validate a resets payload. Every failure mode (offline, timeout, non-2xx, CORS,
 * malformed JSON, unexpected shape) resolves to `null`, so callers need only one fallback path.
 */
export async function fetchResetsPayload(
  url: string,
  options: FetchResetsOptions = {}
): Promise<ResetsPayload | null> {
  const fetchImpl = options.fetchImpl ?? (typeof fetch === 'function' ? fetch : null);
  if (!fetchImpl) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? FETCH_TIMEOUT_MS);
  try {
    const response = await fetchImpl(url, { signal: controller.signal, cache: options.cache });
    if (!response.ok) return null;
    const json: unknown = await response.json();
    return isResetsPayload(json) ? json : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
