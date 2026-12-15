// Cloudflare Pages Function backing the global "I want reset" vote counter.
//
//   GET  /api/votes                -> { count }
//   POST /api/votes { delta?: N }  -> { count } after an atomic +N (default 1, clamped 1..100)
//
// Storage is a single-row D1 table (binding name: DB, database is created once
// in the Cloudflare dashboard — see README). The increment is a single SQL
// UPSERT with RETURNING, so concurrent voters can never lose a count. When the
// DB binding is not configured (or D1 hiccups), both endpoints answer
// 503 { count: null } and the client transparently falls back to per-browser
// localStorage counting, which is what the site did before this existed.

export interface D1Statement {
  bind(...values: unknown[]): D1Statement;
  first<T = unknown>(): Promise<T | null>;
  run(): Promise<unknown>;
}

export interface D1Like {
  prepare(query: string): D1Statement;
}

export interface Env {
  DB?: D1Like;
}

export const MAX_VOTE_DELTA = 100;

// One row only: id is pinned to 1 so the UPSERT always hits the same row.
const ENSURE_TABLE =
  'CREATE TABLE IF NOT EXISTS votes (id INTEGER PRIMARY KEY CHECK (id = 1), n INTEGER NOT NULL DEFAULT 0)';
const READ_COUNT = 'SELECT n AS count FROM votes WHERE id = 1';
const INCREMENT =
  'INSERT INTO votes (id, n) VALUES (1, ?) ON CONFLICT (id) DO UPDATE SET n = n + excluded.n RETURNING n AS count';

const json = (data: unknown, status = 200): Response =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });

export function parseVoteDelta(body: unknown): number {
  if (!body || typeof body !== 'object') return 1;
  const raw = (body as { delta?: unknown }).delta;
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return 1;
  const floored = Math.floor(raw);
  if (floored < 1) return 1;
  if (floored > MAX_VOTE_DELTA) return MAX_VOTE_DELTA;
  return floored;
}

async function readDeltaFromRequest(request?: Request): Promise<number> {
  if (!request) return 1;
  try {
    const text = await request.text();
    if (!text.trim()) return 1;
    return parseVoteDelta(JSON.parse(text));
  } catch {
    return 1;
  }
}

export async function onRequestGet(context: { env: Env }): Promise<Response> {
  const { DB } = context.env;
  if (!DB) return json({ count: null }, 503);
  try {
    await DB.prepare(ENSURE_TABLE).run();
    const row = await DB.prepare(READ_COUNT).first<{ count: number }>();
    return json({ count: row?.count ?? 0 });
  } catch {
    return json({ count: null }, 503);
  }
}

export async function onRequestPost(context: { env: Env; request?: Request }): Promise<Response> {
  const { DB } = context.env;
  if (!DB) return json({ count: null }, 503);
  try {
    const delta = await readDeltaFromRequest(context.request);
    await DB.prepare(ENSURE_TABLE).run();
    const row = await DB.prepare(INCREMENT).bind(delta).first<{ count: number }>();
    return json({ count: typeof row?.count === 'number' ? row.count : null });
  } catch {
    return json({ count: null }, 503);
  }
}
