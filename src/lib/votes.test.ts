import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_VOTE_DELTA,
  onRequestGet,
  onRequestPost,
  parseVoteDelta,
  type D1Like,
  type D1Statement,
} from '../../functions/api/votes';
import { createVoteSyncController, type VoteStorageLike } from './votes';

function createMockD1(initialCount: number | null = null): D1Like {
  let count = initialCount;
  return {
    prepare(query: string): D1Statement {
      let bound: unknown[] = [];
      const stmt: D1Statement = {
        bind(...values: unknown[]) {
          bound = values;
          return stmt;
        },
        async run() {
          return { success: true };
        },
        async first<T = unknown>(): Promise<T | null> {
          if (query.startsWith('SELECT')) {
            return count === null ? null : ({ count } as T);
          }
          if (query.startsWith('INSERT')) {
            const delta = typeof bound[0] === 'number' ? bound[0] : 1;
            count = (count ?? 0) + delta;
            return { count } as T;
          }
          return null;
        },
      };
      return stmt;
    },
  };
}

function createMemoryStorage(initial: Record<string, string> = {}): VoteStorageLike {
  const map = new Map<string, string>(Object.entries(initial));
  return {
    getItem(key) {
      return map.get(key) ?? null;
    },
    setItem(key, value) {
      map.set(key, value);
    },
  };
}

test('parseVoteDelta handles defaults, integers, and bounds safely', () => {
  assert.equal(parseVoteDelta(null), 1);
  assert.equal(parseVoteDelta({}), 1);
  assert.equal(parseVoteDelta({ delta: 0 }), 1);
  assert.equal(parseVoteDelta({ delta: -10 }), 1);
  assert.equal(parseVoteDelta({ delta: 7.9 }), 7);
  assert.equal(parseVoteDelta({ delta: 500 }), MAX_VOTE_DELTA);
});

test('Pages Function GET/POST increments atomically with default +1 and batched delta', async () => {
  const db = createMockD1();

  // Empty table starts at 0
  const get0 = await onRequestGet({ env: { DB: db } });
  assert.equal(get0.status, 200);
  assert.deepEqual(await get0.json(), { count: 0 });

  // Empty POST increments by 1 (backward-compatible)
  const post1 = await onRequestPost({
    env: { DB: db },
    request: new Request('https://example.com/api/votes', { method: 'POST' }),
  });
  assert.equal(post1.status, 200);
  assert.deepEqual(await post1.json(), { count: 1 });

  // Batched POST increments by delta
  const postBatch = await onRequestPost({
    env: { DB: db },
    request: new Request('https://example.com/api/votes', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ delta: 7 }),
    }),
  });
  assert.equal(postBatch.status, 200);
  assert.deepEqual(await postBatch.json(), { count: 8 });

  // Missing DB returns 503 { count: null }
  const noDb = await onRequestGet({ env: {} });
  assert.equal(noDb.status, 503);
  assert.deepEqual(await noDb.json(), { count: null });
});

test('vote client replaces stale higher localStorage cache with authoritative server count', async () => {
  const storage = createMemoryStorage({ 'gemini-reset-want-votes': '99' });
  const observed: Array<number | null> = [];

  const controller = createVoteSyncController({
    storage,
    sendBeaconImpl: null,
    fetchImpl: async () => new Response(JSON.stringify({ count: 15 }), { status: 200 }),
    onChange: (c) => observed.push(c),
  });

  // Initial paint may use cache, then server sync immediately corrects it to 15
  assert.equal(controller.getDisplayCount(), 99);
  await controller.syncFromServer();
  assert.equal(controller.getDisplayCount(), 15);
  assert.equal(storage.getItem('gemini-reset-want-votes'), '15');
  assert.equal(observed[observed.length - 1], 15);
  controller.dispose();
});

test('vote client batches rapid clicks into a single POST with exact delta', async () => {
  const storage = createMemoryStorage();
  let serverTotal = 15;
  const postedDeltas: number[] = [];

  const controller = createVoteSyncController({
    storage,
    debounceMs: 20,
    sendBeaconImpl: null,
    fetchImpl: async (_input, init) => {
      if (init?.method === 'POST') {
        const parsed = JSON.parse(String(init.body)) as { delta: number };
        postedDeltas.push(parsed.delta);
        serverTotal += parsed.delta;
        return new Response(JSON.stringify({ count: serverTotal }), { status: 200 });
      }
      return new Response(JSON.stringify({ count: serverTotal }), { status: 200 });
    },
    onChange: () => {},
  });

  await controller.syncFromServer();
  assert.equal(controller.getDisplayCount(), 15);

  // Rapidly click 6 times
  for (let i = 0; i < 6; i++) {
    controller.recordClick();
  }
  // Optimistic display is immediately 21
  assert.equal(controller.getDisplayCount(), 21);

  await controller.flushNow();
  assert.deepEqual(postedDeltas, [6]);
  assert.equal(controller.getDisplayCount(), 21);
  assert.equal(serverTotal, 21);
  assert.equal(storage.getItem('gemini-reset-want-votes'), '21');
  controller.dispose();
});

test('vote client flushes unsent rapid clicks via sendBeacon on unload', async () => {
  const storage = createMemoryStorage();
  const beaconPayloads: string[] = [];

  const controller = createVoteSyncController({
    storage,
    debounceMs: 5000,
    fetchImpl: async () => new Response(JSON.stringify({ count: 10 }), { status: 200 }),
    sendBeaconImpl: (_url, data) => {
      if (typeof data === 'string') {
        beaconPayloads.push(data);
      } else if (data instanceof Blob) {
        // Blob captured; mark sent
        beaconPayloads.push('blob');
      }
      return true;
    },
    onChange: () => {},
  });

  await controller.syncFromServer();
  controller.recordClick();
  controller.recordClick();
  controller.recordClick();

  controller.flushBeacon();
  assert.equal(beaconPayloads.length, 1);

  // Calling flushBeacon a second time must not double-send
  controller.flushBeacon();
  assert.equal(beaconPayloads.length, 1);
  controller.dispose();
});
