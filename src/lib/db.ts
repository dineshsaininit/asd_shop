import 'server-only'
import pg from 'pg'

pg.types.setTypeParser(20, Number)
pg.types.setTypeParser(1700, Number)

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Row = Record<string, any>
export type Db = { query: (sql: string, params?: unknown[]) => Promise<{ rows: Row[]; rowCount: number | null }> }

const g = globalThis as unknown as { pool?: pg.Pool }
export function pool() {
  if (!g.pool) {
    if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not set')
    g.pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 10, idleTimeoutMillis: 60_000, keepAlive: true })
    g.pool.on('error', (e) => console.error('db pool', e.message))
  }
  return g.pool
}
export const q = async (sql: string, params: unknown[] = []): Promise<Row[]> => (await pool().query(sql, params)).rows
export const one = async (sql: string, params: unknown[] = []): Promise<Row | undefined> => (await q(sql, params))[0]

export async function tx<T>(fn: (db: Db) => Promise<T>): Promise<T> {
  const c = await pool().connect()
  try {
    await c.query('begin')
    const out = await fn(c as unknown as Db)
    await c.query('commit')
    return out
  } catch (e) {
    await c.query('rollback').catch(() => {})
    throw e
  } finally {
    c.release()
  }
}

/** Short in-process cache for rarely changing rows. */
const memo = new Map<string, { at: number; v: Promise<unknown> }>()
export function cached<T>(key: string, ms: number, fn: () => Promise<T>): Promise<T> {
  const hit = memo.get(key)
  if (hit && Date.now() - hit.at < ms) return hit.v as Promise<T>
  const v = fn()
  memo.set(key, { at: Date.now(), v })
  v.catch(() => memo.delete(key))
  return v
}
export const forget = (key: string) => memo.delete(key)
