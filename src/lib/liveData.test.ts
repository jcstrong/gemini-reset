import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import type { ResetEvent, ResetsPayload } from './types';
import {
  fetchResetsPayload,
  findNewResets,
  isResetsPayload,
  newestReset,
  UPSTREAM_RESETS_URL,
} from './liveData';

const snapshotPath = path.resolve(process.cwd(), 'public/data/resets.json');
const snapshot = JSON.parse(fs.readFileSync(snapshotPath, 'utf8')) as ResetsPayload;

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function makeEvent(overrides: Partial<ResetEvent>): ResetEvent {
  return { ...clone(snapshot.data[0]), ...overrides };
}

function respondingWith(body: unknown, init: { ok?: boolean; status?: number } = {}): typeof fetch {
  const ok = init.ok ?? true;
  return (async () =>
    new Response(JSON.stringify(body), {
      status: init.status ?? (ok ? 200 : 500),
      headers: { 'content-type': 'application/json' },
    })) as typeof fetch;
}

test('isResetsPayload accepts the bundled snapshot and rejects malformed payloads', () => {
  assert.equal(isResetsPayload(snapshot), true);
  assert.equal(isResetsPayload(null), false);
  assert.equal(isResetsPayload({}), false);
  assert.equal(isResetsPayload({ data: [], meta: snapshot.meta }), false);
  assert.equal(isResetsPayload({ data: [{ id: 'x' }], meta: snapshot.meta }), false);
  const noMeta = clone(snapshot);
  (noMeta as { meta?: unknown }).meta = { api_version: 'v1' };
  assert.equal(isResetsPayload(noMeta), false);
  assert.equal(isResetsPayload('<html>upstream error page</html>'), false);
});

test('newestReset picks the latest reset regardless of array order and skips limit changes', () => {
  const expectedId = snapshot.data.find((event) => event.kind === 'reset' && event.announced_at.startsWith('2026-12-05'))?.id;
  assert.ok(expectedId, 'snapshot should contain the Dec 5, 2026 reset');
  assert.equal(newestReset(snapshot)?.id, expectedId);

  const shuffled = clone(snapshot);
  shuffled.data.reverse();
  assert.equal(newestReset(shuffled)?.id, expectedId);

  const onlyLimitChanges: ResetsPayload = {
    data: snapshot.data.filter((event) => event.kind !== 'reset'),
    meta: snapshot.meta,
  };
  assert.equal(newestReset(onlyLimitChanges), null);
});

test('findNewResets reports only reset events that were not known before', () => {
  const landed = makeEvent({ id: '9999', announced_at: '2026-12-20T10:00:00.000Z' });
  const policy = makeEvent({ id: '9998', kind: 'limit_change', announced_at: '2026-12-21T10:00:00.000Z' });

  assert.deepEqual(findNewResets(null, snapshot), [], 'first load never counts as new');
  assert.deepEqual(findNewResets(snapshot, clone(snapshot)), [], 'same payload → nothing new');
  assert.deepEqual(
    findNewResets(snapshot, { data: [landed, ...snapshot.data], meta: snapshot.meta }).map((e) => e.id),
    ['9999']
  );
  assert.deepEqual(
    findNewResets(snapshot, { data: [policy, ...snapshot.data], meta: snapshot.meta }),
    [],
    'a limit change is not a reset'
  );
});

test('fetchResetsPayload returns the payload on 2xx and null on every failure mode', async () => {
  const url = UPSTREAM_RESETS_URL;

  assert.deepEqual(await fetchResetsPayload(url, { fetchImpl: respondingWith(snapshot) }), snapshot);

  assert.equal(await fetchResetsPayload(url, { fetchImpl: respondingWith(snapshot, { ok: false, status: 503 }) }), null);
  assert.equal(
    await fetchResetsPayload(url, {
      fetchImpl: (async () => {
        throw new TypeError('Failed to fetch');
      }) as typeof fetch,
    }),
    null
  );
  assert.equal(
    await fetchResetsPayload(url, {
      fetchImpl: (async () => new Response('{not json', { status: 200 })) as typeof fetch,
    }),
    null
  );
  assert.equal(await fetchResetsPayload(url, { fetchImpl: respondingWith({ data: [] }) }), null);

  const hanging: typeof fetch = ((_input, init) =>
    new Promise((_resolve, reject) => {
      init?.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')));
    })) as typeof fetch;
  assert.equal(await fetchResetsPayload(url, { fetchImpl: hanging, timeoutMs: 20 }), null, 'timeout resolves to null');
});
