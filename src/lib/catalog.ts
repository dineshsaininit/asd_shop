import 'server-only'
import { one, q, type Row } from './db'

/** Plan price after any running deal, rounded to a whole rupee. Needs aliases p (products) and pl (plans). */
export const EFF = `(case when p.deal_ends_at > now() and p.deal_pct > 0 then (round(pl.price * (100 - p.deal_pct) / 10000.0) * 100)::int else pl.price end)`
export const LIVE = `p.status = 'live' and s.status = 'approved'`
const SOLD_OUT = `(p.key_mode = 'pool' and not exists (select 1 from license_pool k where k.product_id = p.id and k.license_id is null))`

const CARD = `select p.id, p.slug, p.name, p.tagline, p.palette, p.pattern, p.images[1] image, p.rating_avg, p.rating_count, p.sold, p.platforms, p.delivery, p.custom,
  case when p.deal_ends_at > now() and p.deal_pct > 0 then p.deal_ends_at end deal_ends_at,
  s.store_name, s.slug seller_slug, c.name category, c.slug category_slug, x.plan_id, x.price, x.mrp, x.term_days, x.plan_count, ${SOLD_OUT} sold_out
  from products p join sellers s on s.id = p.seller_id join categories c on c.id = p.category_id
  join lateral (select pl.id plan_id, ${EFF} price, pl.mrp, pl.term_days, count(*) over () plan_count from plans pl where pl.product_id = p.id and pl.active order by pl.price limit 1) x on true`

export type Filters = { q?: string; category?: string; seller?: string; platform?: string; delivery?: string; min?: number; max?: number; rating?: number; term?: string; deals?: boolean; sort?: string; page?: number }
const SORT: Record<string, string> = {
  popular: 'p.sold desc, p.id', new: 'p.published_at desc nulls last, p.id', price: 'x.price, p.id', '-price': 'x.price desc, p.id',
  rating: 'p.rating_avg desc, p.rating_count desc, p.id', discount: '(1 - x.price::real / greatest(x.mrp,1)) desc, p.id',
}
export const PAGE = 24
export async function search(f: Filters) {
  const w = [LIVE], a: unknown[] = []
  const add = (sql: string, v: unknown) => { a.push(v); w.push(sql.replaceAll('?', `$${a.length}`)) }
  let order = SORT[f.sort ?? ''] ?? SORT.popular
  if (f.q) {
    add(`(p.name || ' ' || p.tagline || ' ' || s.store_name || ' ' || c.name || ' ' || array_to_string(p.features,' ') ilike '%' || replace(replace(?, '%', ''), '_', '') || '%' or word_similarity(?, p.name || ' ' || p.tagline || ' ' || c.name) > 0.45)`, f.q)
    if (!f.sort) order = `(p.name ilike $${a.length} || '%') desc, word_similarity($${a.length}, p.name) desc, p.sold desc, p.id`
  }
  if (f.category) add('c.slug = ?', f.category)
  if (f.seller) add('s.slug = ?', f.seller)
  if (f.platform) add('? = any(p.platforms)', f.platform)
  if (f.delivery) add('p.delivery = ?', f.delivery)
  if (f.min) add('x.price >= ?', f.min * 100)
  if (f.max !== undefined && f.max >= 0) add('x.price <= ?', f.max * 100)
  if (f.rating) add('p.rating_avg >= ?', f.rating)
  if (f.term === 'lifetime') w.push('exists (select 1 from plans z where z.product_id = p.id and z.active and z.term_days is null)')
  if (f.deals) w.push('p.deal_ends_at > now() and p.deal_pct > 0')
  const sql = CARD.replace('select p.id', 'select count(*) over () total, p.id')
  const rows = await q(`${sql} where ${w.join(' and ')} order by ${order} limit ${PAGE} offset ${PAGE * ((f.page ?? 1) - 1)}`, a)
  return { rows, total: rows[0]?.total ?? 0 }
}
export const cardsByIds = async (ids: number[]) => {
  if (!ids.length) return []
  const rows = await q(`${CARD} where ${LIVE} and p.id = any($1::int[])`, [ids])
  return ids.map((i) => rows.find((r) => r.id === i)).filter(Boolean) as Row[]
}
export const homeRows = async () => {
  const [featured, deals, top, fresh] = await Promise.all([
    q(`${CARD} where ${LIVE} and p.featured order by p.sold desc limit 9`),
    q(`${CARD} where ${LIVE} and p.deal_ends_at > now() and p.deal_pct > 0 order by p.deal_ends_at limit 10`),
    q(`${CARD} where ${LIVE} order by p.sold desc, p.id limit 10`),
    q(`${CARD} where ${LIVE} order by p.published_at desc nulls last limit 10`),
  ])
  return { featured: featured.length ? featured : top.slice(0, 8), deals, top, fresh }
}
export const wishCards = (userId: number) => q(`${CARD} join wishlist w on w.product_id = p.id and w.user_id = $1 where ${LIVE} order by w.added_at desc`, [userId])
export const related = (catId: number, notId: number) => q(`${CARD} where ${LIVE} and p.category_id = $1 and p.id <> $2 order by p.sold desc limit 6`, [catId, notId])
export const alsoBought = (id: number) => q(`${CARD} where ${LIVE} and p.id in (select i2.product_id from order_items i1 join orders o1 on o1.id=i1.order_id join orders o2 on o2.user_id=o1.user_id join order_items i2 on i2.order_id=o2.id where i1.product_id=$1 and i2.product_id<>$1 and o2.paid_at is not null) order by p.sold desc limit 6`, [id])

/** Full product. `any` lets owners and admins preview listings that are not live. */
export async function product(slug: string) {
  const p = await one(`select p.*, s.store_name, s.slug seller_slug, s.status seller_status, s.user_id seller_user, s.tagline seller_tagline, s.hue seller_hue, s.created_at seller_since,
      c.name category, c.slug category_slug, ${SOLD_OUT} sold_out, (p.deal_ends_at > now() and p.deal_pct > 0) on_deal,
      (select coalesce(sum(sold),0) from products z where z.seller_id = s.id) seller_sold
    from products p join sellers s on s.id = p.seller_id join categories c on c.id = p.category_id where p.slug = $1`, [slug])
  if (!p) return null
  const [plans, reviews, questions, releases, stars] = await Promise.all([
    q(`select pl.id, pl.name, ${EFF} price, pl.mrp, pl.term_days, pl.seats, pl.perks from plans pl join products p on p.id = pl.product_id where p.id = $1 and pl.active order by pl.sort, pl.price`, [p.id]),
    q(`select r.*, u.name from reviews r join users u on u.id = r.user_id where r.product_id = $1 and not r.hidden order by r.created_at desc limit 30`, [p.id]),
    q(`select x.*, u.name from questions x join users u on u.id = x.user_id where x.product_id = $1 order by (x.answer is null), x.created_at desc limit 30`, [p.id]),
    q(`select id, version, notes, created_at from releases where product_id = $1 order by id desc limit 10`, [p.id]),
    q(`select rating, count(*) n from reviews where product_id = $1 and not hidden group by 1`, [p.id]),
  ])
  return { p, plans, reviews, questions, releases, stars }
}
