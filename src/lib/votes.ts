// Client-side controller for the global "I want reset" vote counter.
//
// Responsibilities:
// 1. Treat GET /api/votes as authoritative (never let a stale localStorage value
//    mask the real server total).
// 2. Coalesce rapid multi-clicks into batched POST /api/votes { delta } requests
//    so every single click counts ("点几次加几") without serial RTT bottlenecks.
// 3. Flush remaining unsent clicks via sendBeacon / keepalive on pagehide or
//    tab hide so refreshing immediately after clicking never drops votes.
// 4. Periodically & on tab-focus re-sync with the server so votes from other
//    visitors appear automatically without a manual reload.

export const WANT_RESET_CACHE_KEY = 'gemini-reset-want-votes';
export const VOTES_API_URL = '/api/votes';
export const MAX_BATCH_DELTA = 100;
export const FLUSH_DEBOUNCE_MS = 150;
export const IMMEDIATE_FLUSH_THRESHOLD = 20;
export const POLL_INTERVAL_MS = 15_000;

export interface VoteStorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

export interface VoteSyncOptions {
  apiUrl?: string;
  cacheKey?: string;
  debounceMs?: number;
  immediateThreshold?: number;
  fetchImpl?: typeof fetch;
  sendBeaconImpl?: ((url: string, data?: BodyInit | null) => boolean) | null;
  storage?: VoteStorageLike | null;
  onChange: (count: number | null) => void;
}

export interface VoteSyncController {
  getDisplayCount(): number | null;
  syncFromServer(): Promise<void>;
  recordClick(): void;
  flushNow(): Promise<void>;
  flushBeacon(): void;
  dispose(): void;
}

function getDefaultStorage(): VoteStorageLike | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

function readCachedVotes(storage: VoteStorageLike | null, cacheKey: string): number {
  if (!storage) return 0;
  try {
    const raw = storage.getItem(cacheKey);
    if (raw) {
      const parsed = Number.parseInt(raw, 10);
      if (Number.isFinite(parsed) && parsed >= 0) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return 0;
}

function writeCachedVotes(storage: VoteStorageLike | null, cacheKey: string, count: number): void {
  if (!storage) return;
  try {
    storage.setItem(cacheKey, String(count));
  } catch {
    // ignore storage errors
  }
}

export function createVoteSyncController(options: VoteSyncOptions): VoteSyncController {
  const apiUrl = options.apiUrl ?? VOTES_API_URL;
  const cacheKey = options.cacheKey ?? WANT_RESET_CACHE_KEY;
  const debounceMs = options.debounceMs ?? FLUSH_DEBOUNCE_MS;
  const immediateThreshold = options.immediateThreshold ?? IMMEDIATE_FLUSH_THRESHOLD;
  const fetchImpl = options.fetchImpl ?? ((...args: Parameters<typeof fetch>) => fetch(...args));
  const sendBeaconImpl =
    options.sendBeaconImpl !== undefined
      ? options.sendBeaconImpl
      : typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function'
        ? (url: string, data?: BodyInit | null) => navigator.sendBeacon(url, data)
        : null;
  const storage = options.storage !== undefined ? options.storage : getDefaultStorage();

  let serverCount: number | null = null;
  let hasResolvedInitialSync = false;
  let localFallback = readCachedVotes(storage, cacheKey);
  let pendingDelta = 0;
  let inFlightDelta = 0;
  let offlineDelta = 0;
  let flushTimer: ReturnType<typeof setTimeout> | null = null;
  let disposed = false;

  const getDisplayCount = (): number | null => {
    if (serverCount !== null) {
      return serverCount + pendingDelta + inFlightDelta + offlineDelta;
    }
    const unsyncedTotal = localFallback + pendingDelta + inFlightDelta + offlineDelta;
    if (hasResolvedInitialSync || unsyncedTotal > 0) {
      return unsyncedTotal;
    }
    return null;
  };

  const emit = () => {
    if (!disposed) {
      options.onChange(getDisplayCount());
    }
  };

  const clearFlushTimer = () => {
    if (flushTimer !== null) {
      clearTimeout(flushTimer);
      flushTimer = null;
    }
  };

  const syncFromServer = async (): Promise<void> => {
    try {
      const res = await fetchImpl(apiUrl, { cache: 'no-store' });
      if (!res.ok) throw new Error(`votes API ${res.status}`);
      const data = (await res.json()) as { count?: unknown };
      const count = typeof data.count === 'number' && data.count >= 0 ? data.count : null;
      if (count === null || disposed) return;
      hasResolvedInitialSync = true;
      // Server is authoritative: never let a stale localStorage value mask it.
      serverCount = count;
      offlineDelta = 0;
      writeCachedVotes(storage, cacheKey, count);
      emit();
    } catch {
      if (disposed) return;
      hasResolvedInitialSync = true;
      emit();
    }
  };

  const flushNow = async (): Promise<void> => {
    clearFlushTimer();
    if (disposed || inFlightDelta > 0 || pendingDelta <= 0) return;

    const batch = Math.min(pendingDelta, MAX_BATCH_DELTA);
    pendingDelta -= batch;
    inFlightDelta = batch;

    try {
      const res = await fetchImpl(apiUrl, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ delta: batch }),
        keepalive: true,
      });
      if (!res.ok) throw new Error(`votes API ${res.status}`);
      const data = (await res.json()) as { count?: unknown };
      const count = typeof data.count === 'number' && data.count >= 0 ? data.count : null;
      inFlightDelta = 0;
      if (count !== null) {
        hasResolvedInitialSync = true;
        serverCount = serverCount === null ? count : Math.max(serverCount, count);
        offlineDelta = 0;
        writeCachedVotes(storage, cacheKey, serverCount);
      } else {
        offlineDelta += batch;
      }
      emit();
      if (!disposed && pendingDelta > 0) {
        void flushNow();
      }
    } catch {
      inFlightDelta = 0;
      if (serverCount === null) {
        localFallback += batch;
        writeCachedVotes(storage, cacheKey, localFallback);
      } else {
        offlineDelta += batch;
      }
      emit();
    }
  };

  const recordClick = () => {
    if (disposed) return;
    pendingDelta += 1;
    emit();

    if (pendingDelta >= immediateThreshold) {
      void flushNow();
      return;
    }

    if (flushTimer === null && inFlightDelta === 0) {
      flushTimer = setTimeout(() => {
        flushTimer = null;
        void flushNow();
      }, debounceMs);
    }
  };

  const flushBeacon = () => {
    clearFlushTimer();
    if (pendingDelta <= 0) return;

    while (pendingDelta > 0) {
      const batch = Math.min(pendingDelta, MAX_BATCH_DELTA);
      pendingDelta -= batch;
      const payload = JSON.stringify({ delta: batch });

      let sent = false;
      if (sendBeaconImpl) {
        try {
          const body =
            typeof Blob !== 'undefined'
              ? new Blob([payload], { type: 'application/json' })
              : payload;
          sent = sendBeaconImpl(apiUrl, body);
        } catch {
          sent = false;
        }
      }

      if (!sent) {
        void fetchImpl(apiUrl, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: payload,
          keepalive: true,
        }).catch(() => {
          // best-effort on unload
        });
      }
    }
  };

  const dispose = () => {
    disposed = true;
    clearFlushTimer();
  };

  return {
    getDisplayCount,
    syncFromServer,
    recordClick,
    flushNow,
    flushBeacon,
    dispose,
  };
}
