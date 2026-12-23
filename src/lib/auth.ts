import 'server-only'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { cache } from 'react'
import { one, q } from './db'
import { sha, token } from './crypto'

const COOKIE = 'as_session', CART = 'as_cart', DAYS = 30
const opts = { httpOnly: true, sameSite: 'lax' as const, secure: process.env.NODE_ENV === 'production', path: '/', maxAge: DAYS * 86400 }

export type User = {
  id: number; name: string; email: string; phone: string | null; role: 'user' | 'admin'; company: string | null; gstin: string | null; state: string | null
  sellerId: number | null; sellerStatus: string | null; storeName: string | null; unread: number
}
export const getUser = cache(async (): Promise<User | null> => {
  const t = (await cookies()).get(COOKIE)?.value
  if (!t) return null
  const u = await one(
    `select u.id,u.name,u.email,u.phone,u.role,u.company,u.gstin,u.state, s.id "sellerId", s.status "sellerStatus", s.store_name "storeName",
       (select count(*) from notifications n where n.user_id=u.id and not n.read) unread
     from sessions x join users u on u.id=x.user_id left join sellers s on s.user_id=u.id
     where x.token_hash=$1 and x.expires_at>now() and u.status='active'`, [sha(t)])
  return (u as User) ?? null
})
export async function needUser(next = '/account') {
  const u = await getUser()
  if (!u) redirect(`/login?next=${encodeURIComponent(next)}`)
  return u
}
export async function needAdmin() {
  const u = await needUser('/developer')
  if (u.role !== 'admin') redirect('/')
  return u
}
/** A seller whose fee is paid and who is not suspended. */
export async function needSeller() {
  const u = await needUser('/seller')
  if (!u.sellerId || u.sellerStatus === 'unpaid') redirect('/sell')
  return u as User & { sellerId: number; sellerStatus: string; storeName: string }
}

export async function cartOwner(create = false): Promise<string | null> {
  const u = await getUser()
  if (u) return `u:${u.id}`
  const jar = await cookies()
  let g = jar.get(CART)?.value
  if (!g && create) { g = token(); jar.set(CART, g, opts) }
  return g ? `g:${sha(g)}` : null
}
export async function signIn(userId: number) {
  const jar = await cookies(), t = token()
  await q(`insert into sessions values ($1,$2, now() + interval '${DAYS} days')`, [sha(t), userId])
  jar.set(COOKIE, t, opts)
  const g = jar.get(CART)?.value
  if (g) {
    await q(`insert into cart_items (owner,plan_id,qty) select $1,plan_id,qty from cart_items where owner=$2 on conflict (owner,plan_id) do nothing`, [`u:${userId}`, `g:${sha(g)}`])
    await q('delete from cart_items where owner=$1', [`g:${sha(g)}`])
    jar.delete(CART)
  }
  q('delete from sessions where expires_at<now()').catch(() => {})
}
export async function signOut() {
  const jar = await cookies(), t = jar.get(COOKIE)?.value
  if (t) await q('delete from sessions where token_hash=$1', [sha(t)])
  jar.delete(COOKIE)
}

const hits = new Map<string, number[]>()
/** Sliding-window limiter, per server process. */
export function limited(key: string, max: number, ms: number) {
  const now = Date.now(), list = (hits.get(key) ?? []).filter((t) => now - t < ms)
  list.push(now)
  hits.set(key, list)
  if (hits.size > 10_000) hits.clear()
  return list.length > max
}
