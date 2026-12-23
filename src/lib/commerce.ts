import 'server-only'
import { one, pool, q, tx, type Db, type Row } from './db'
import { EFF, LIVE } from './catalog'
import { licenseKey, orderNumber } from './crypto'
import { inr } from './format'
import { mail } from './mail'
import * as rzp from './razorpay'
import { appUrl, settings } from './settings'

/** An error whose message is safe to show to the person using the site. */
export class Oops extends Error {}

export const notify = (db: Db, userId: number, title: string, body: string, href: string) =>
  db.query('insert into notifications (user_id,title,body,href) values ($1,$2,$3,$4)', [userId, title, body, href])
export const audit = (actor: number, action: string, target = '', detail = '') =>
  q('insert into audit (actor_id,action,target,detail) values ($1,$2,$3,$4)', [actor, action, target, detail])
const admins = async (db: Db) => (await db.query("select id from users where role='admin' and status='active'")).rows
export async function tellAdmins(db: Db, title: string, body: string, href: string) {
  for (const a of await admins(db)) await notify(db, a.id, title, body, href)
}

/* ---------- Cart and pricing ---------- */
const LINE = (from: string, qty: string, ok: string) => `select ${qty} qty, pl.id plan_id, pl.name plan_name, ${EFF} price, pl.mrp, pl.term_days, pl.seats, p.id product_id, p.slug, p.name, p.palette, p.pattern, p.category_id, p.custom,
        s.id seller_id, s.store_name, s.user_id seller_user, c.name category,
        (${LIVE} and pl.active and ${ok} and not (p.key_mode='pool' and not exists (select 1 from license_pool k where k.product_id=p.id and k.license_id is null))) available
      from ${from} join products p on p.id=pl.product_id join sellers s on s.id=p.seller_id join categories c on c.id=p.category_id`
export const cartLines = (owner: string | null) => owner
  ? q(`${LINE('cart_items ci join plans pl on pl.id=ci.plan_id', 'ci.qty', 'not p.custom')} where ci.owner=$1 order by ci.added_at`, [owner])
  : Promise.resolve([] as Row[])

/** One plan of a made-to-order product, shaped like a cart line. */
export const planLine = (planId: number) => q(`${LINE('plans pl', '1', 'p.custom')} where pl.id=$1`, [planId])
/** Advance and balance for a total. Neither part may be under ₹1, the least Razorpay accepts. */
export function split(total: number, bps: number) {
  let advance = Math.min(total, Math.max(100, Math.round((total * bps) / 1000000) * 100))
  if (total - advance < 100) advance = total
  return { advance, balance: total - advance }
}

export async function findCoupon(code: string, lines: Row[], userId: number | null) {
  const c = await one('select * from coupons where code=$1 and active', [code.trim().toUpperCase()])
  if (!c) throw new Oops('That coupon code does not exist.')
  if (c.expires_at && new Date(c.expires_at) < new Date()) throw new Oops('That coupon has expired.')
  if (c.usage_limit !== null && c.used >= c.usage_limit) throw new Oops('That coupon has been fully used.')
  if (userId) {
    const n = await one("select count(*) n from orders where user_id=$1 and coupon_id=$2 and paid_at is not null", [userId, c.id])
    if (n!.n >= c.per_user) throw new Oops('You have already used this coupon.')
  }
  const base = lines.filter((l) => !c.seller_id || l.seller_id === c.seller_id).reduce((a, l) => a + l.price * l.qty, 0)
  if (!base) throw new Oops('That coupon does not apply to anything in your cart.')
  if (base < c.min_total) throw new Oops(`Add ${inr(c.min_total - base)} more to use this coupon.`)
  return c
}

export function quote(lines: Row[], coupon: Row | null, gstBps: number, commissionBps: number) {
  const subtotal = lines.reduce((a, l) => a + l.price * l.qty, 0)
  const applies = (l: Row) => coupon && (!coupon.seller_id || l.seller_id === coupon.seller_id)
  const base = lines.filter(applies).reduce((a, l) => a + l.price * l.qty, 0)
  let discount = 0
  if (coupon && base) {
    discount = coupon.kind === 'percent' ? Math.round((base * coupon.value) / 100) : coupon.value
    if (coupon.max_discount) discount = Math.min(discount, coupon.max_discount)
    discount = Math.min(discount, base)
  }
  let left = discount, leftBase = base
  const items = lines.map((l) => {
    const gross = l.price * l.qty
    let d = 0
    if (applies(l) && leftBase) { d = Math.round((left * gross) / leftBase); left -= d; leftBase -= gross }
    // A seller's coupon comes out of the seller's share; a platform coupon is paid for by the platform.
    const sellerBase = coupon?.seller_id ? gross - d : gross
    const commission = Math.round((sellerBase * (l.commission_bps ?? commissionBps)) / 10000)
    return { ...l, gross, discount: d, total: gross - d, commission, earning: sellerBase - commission } as Row
  })
  const total = subtotal - discount
  return { items, subtotal, discount, total, tax: total - Math.round((total * 10000) / (10000 + gstBps)), saved: lines.reduce((a, l) => a + Math.max(0, l.mrp - l.price) * l.qty, 0) + discount }
}

/* ---------- Payments ---------- */
export type PayStart = { mode: 'razorpay' | 'demo' | 'free'; paymentId: number; amount: number; key?: string; rzpOrderId?: string }

async function openPayment(purpose: 'order' | 'seller_fee' | 'advance' | 'balance', refId: number, userId: number, amount: number, receipt: string): Promise<PayStart> {
  if (amount > 0 && amount < 100) throw new Oops('The smallest amount we can charge is ₹1.')
  const mode = amount === 0 ? 'free' : rzp.rzpReady() ? 'razorpay' : rzp.demoPay() ? 'demo' : null
  if (!mode) throw new Oops('Payments are not switched on yet. Please try again later.')
  // Reusing the open attempt means one purchase can never be charged through two Razorpay orders.
  const open = await one("select * from payments where purpose=$1 and ref_id=$2 and amount=$3 and mode=$4 and status<>'paid' order by id desc limit 1", [purpose, refId, amount, mode])
  if (open) return { mode, paymentId: open.id, amount, key: rzp.rzpKey(), rzpOrderId: open.rzp_order_id ?? undefined }
  let rzpOrderId: string | undefined
  if (mode === 'razorpay') {
    try { rzpOrderId = (await rzp.createOrder(amount, receipt, { purpose, ref: String(refId) })).id }
    catch (e) { console.error(e); throw new Oops('Razorpay could not start this payment. Please try again in a minute.') }
  }
  const p = await one('insert into payments (purpose,ref_id,user_id,amount,mode,rzp_order_id) values ($1,$2,$3,$4,$5,$6) returning id', [purpose, refId, userId, amount, mode, rzpOrderId ?? null])
  return { mode, paymentId: p!.id, amount, key: rzp.rzpKey(), rzpOrderId }
}

export async function placeOrder(user: { id: number }, lines: Row[], couponCode: string | null, billing: Record<string, string>, job?: { brief: string; needBy: string | null; files: string[] }) {
  const cfg = await settings()
  if (cfg.salesPaused) throw new Oops('The shop is paused for maintenance. Please try again shortly.')
  if (!lines.length) throw new Oops('Your cart is empty.')
  const bad = lines.find((l) => !l.available)
  if (bad) throw new Oops(`${bad.name} is no longer available. Remove it to continue.`)
  const own = lines.find((l) => l.seller_user === user.id)
  if (own) throw new Oops(`${own.name} is your own product, so you can't buy it.`)
  const rates = Object.fromEntries((await q('select id, commission_bps from sellers where id = any($1::int[])', [lines.map((l) => l.seller_id)])).map((r) => [r.id, r.commission_bps]))
  const coupon = couponCode ? await findCoupon(couponCode, lines, user.id) : null
  const t = quote(lines.map((l) => ({ ...l, commission_bps: rates[l.seller_id] })), coupon, cfg.gstBps, cfg.commissionBps)
  const number = orderNumber(), part = split(t.total, cfg.advanceBps)
  const orderId = await tx(async (db) => {
    const o = (await db.query('insert into orders (number,user_id,subtotal,discount,tax,total,coupon_id,coupon_code,billing) values ($1,$2,$3,$4,$5,$6,$7,$8,$9) returning id',
      [number, user.id, t.subtotal, t.discount, t.tax, t.total, coupon?.id ?? null, coupon?.code ?? null, JSON.stringify(billing)])).rows[0]
    for (const i of t.items)
      await db.query('insert into order_items (order_id,product_id,plan_id,seller_id,title,plan_name,term_days,seats,qty,unit_price,discount,total,commission,earning) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)',
        [o.id, i.product_id, i.plan_id, i.seller_id, i.name, i.plan_name, i.term_days, i.seats * i.qty, i.qty, i.price, i.discount, i.total, i.commission, i.earning])
    if (job) {
      const l = t.items[0]
      await db.query('insert into projects (order_id,seller_id,brief,need_by,advance,balance) values ($1,$2,$3,$4,$5,$6)', [o.id, l.seller_id, job.brief, job.needBy, part.advance, part.balance])
      const chat = (await db.query('insert into chats (user_id,seller_id,product_id,order_id) values ($1,$2,$3,$4) returning id', [user.id, l.seller_id, l.product_id, o.id])).rows[0]
      const files = (await db.query("select id from files where id=any($1::text[]) and user_id=$2 and kind='chat'", [job.files, user.id])).rows
      if (files.length !== job.files.length) throw new Oops('One of your files could not be found. Please attach it again.')
      for (const f of files) await db.query('insert into messages (chat_id,user_id,file_id) values ($1,$2,$3)', [chat.id, user.id, f.id])
    }
    return o.id as number
  })
  const pay = job ? await openPayment('advance', orderId, user.id, part.advance, `${number}-A`) : await openPayment('order', orderId, user.id, t.total, number)
  if (pay.mode === 'free') await settle({ paymentId: pay.paymentId, amount: 0 })
  return { number, pay }
}
export async function resumeOrder(userId: number, number: string) {
  const o = await one("select o.*, pr.stage, pr.advance, pr.balance from orders o left join projects pr on pr.order_id=o.id where o.number=$1 and o.user_id=$2 and o.status in ('created','failed')", [number, userId])
  if (!o) throw new Oops('This order can no longer be paid.')
  if (o.stage && o.stage !== 'advance_due') {
    if (o.stage !== 'delivered') throw new Oops('You can pay the balance once the maker delivers.')
    const pay = await openPayment('balance', o.id, userId, o.balance, `${o.number}-B`)
    if (pay.mode === 'free') await settle({ paymentId: pay.paymentId, amount: 0 })
    return pay
  }
  if (Date.now() - new Date(o.created_at).getTime() > 86400_000) throw new Oops('This order has expired. Please place it again.')
  if (o.stage) return openPayment('advance', o.id, userId, o.advance, `${o.number}-A`)
  return openPayment('order', o.id, userId, o.total, o.number)
}
export async function sellerFeePayment(userId: number) {
  const s = await one('select * from sellers where user_id=$1', [userId])
  if (!s) throw new Oops('Fill in your store details first.')
  if (s.fee_paid_at) throw new Oops('Your registration fee is already paid.')
  const pay = await openPayment('seller_fee', s.id, userId, (await settings()).sellerFee, `STORE-${s.id}`)
  if (pay.mode === 'free') await settle({ paymentId: pay.paymentId, amount: 0 })
  return pay
}

/** Marks a payment paid and delivers what was bought. Safe to call twice (browser callback and webhook both do). */
export async function settle(x: { paymentId?: number; rzpOrderId?: string; rzpPaymentId?: string; amount: number }) {
  const cfg = await settings()
  const mails: [string, string, string][] = []
  const res = await tx(async (db) => {
    const p = (await db.query(`select * from payments where ${x.paymentId ? 'id' : 'rzp_order_id'}=$1 for update`, [x.paymentId ?? x.rzpOrderId])).rows[0]
    if (!p) throw new Oops('Payment not found.')
    const order = p.purpose !== 'seller_fee' ? (await db.query('select * from orders where id=$1 for update', [p.ref_id])).rows[0] : null
    const done = { purpose: p.purpose as string, number: order?.number as string | undefined }
    if (p.status === 'paid') return done
    if (x.amount !== p.amount) throw new Oops('The paid amount does not match this order.')
    await db.query("update payments set status='paid', rzp_payment_id=$2, paid_at=now(), error=null where id=$1", [p.id, x.rzpPaymentId ?? null])
    const user = (await db.query('select id,name,email from users where id=$1', [p.user_id])).rows[0]

    if (!order) {
      await db.query("update sellers set status = case when status='unpaid' then 'pending' else status end, fee_paid_at=coalesce(fee_paid_at,now()) where id=$1", [p.ref_id])
      await notify(db, user.id, 'Registration fee received', 'Your store is now in review. You can start adding products.', '/seller')
      await tellAdmins(db, 'New store to review', `${user.name} paid the registration fee.`, '/developer/sellers')
      mails.push([user.email, 'Your store registration fee is received', `Hi ${user.name},\n\nWe received your one-time registration fee of ${inr(p.amount)}. Your store is being reviewed, and you can add products meanwhile:\n${appUrl()}/seller`])
      return done
    }
    if (order.paid_at) return done
    const job = p.purpose === 'order' ? null : (await db.query('select * from projects where order_id=$1 for update', [order.id])).rows[0]
    if (job?.stage === 'cancelled') {
      await tellAdmins(db, 'Payment on a cancelled order', `${inr(p.amount)} arrived for ${order.number} after it was cancelled. Refund it from the Razorpay dashboard.`, `/orders/${order.number}`)
      return done
    }
    if (p.purpose === 'advance') {
      await db.query("update projects set stage='new', advance_paid_at=now(), updated_at=now() where order_id=$1 and stage='advance_due'", [order.id])
      const i = (await db.query('select i.title, s.user_id seller_user, u.email, u.name from order_items i join sellers s on s.id=i.seller_id join users u on u.id=s.user_id where i.order_id=$1', [order.id])).rows[0]
      await notify(db, i.seller_user, `New order: ${i.title}`, `${user.name} paid the advance. Read what they need and accept it.`, `/seller/orders/${order.number}`)
      await notify(db, order.user_id, 'Advance received', `${order.number}: the maker has your description and will reply soon.`, `/orders/${order.number}`)
      mails.push([user.email, `We received your advance for ${order.number}`, `Hi ${user.name},\n\nWe received ${inr(p.amount)} for ${i.title}. The maker has your description. You pay the remaining ${inr(job!.balance)} when it is ready.\n\nFollow it and chat with the maker: ${appUrl()}/orders/${order.number}`],
        [i.email, `New order ${order.number}`, `Hi ${i.name},\n\n${user.name} ordered ${i.title} and paid the advance. Read what they need and accept it:\n${appUrl()}/seller/orders/${order.number}`])
      return done
    }
    if (job) await db.query("update projects set stage='done', updated_at=now() where order_id=$1", [order.id])
    await db.query("update orders set status='paid', paid_at=now(), payment_mode=$2 where id=$1", [order.id, p.mode])
    const items = (await db.query('select i.*, p.key_mode, p.name, s.user_id seller_user from order_items i join products p on p.id=i.product_id join sellers s on s.id=i.seller_id where i.order_id=$1 order by i.id', [order.id])).rows
    for (const i of items) {
      await db.query("update order_items set status='active' where id=$1", [i.id])
      let key: string | null = licenseKey(), slot: Row | undefined
      if (i.key_mode === 'pool') {
        slot = (await db.query('select id,key from license_pool where product_id=$1 and license_id is null order by id limit 1 for update skip locked', [i.product_id])).rows[0]
        key = slot?.key ?? null
      }
      const lic = (await db.query('insert into licenses (order_item_id,user_id,product_id,key,seats,status,expires_at) values ($1,$2,$3,$4,$5,$6, case when $7::int is null then null else now() + $7::int * interval \'1 day\' end) returning id',
        [i.id, order.user_id, i.product_id, key, i.seats, key ? 'active' : 'awaiting_key', i.term_days])).rows[0]
      if (slot) await db.query('update license_pool set license_id=$1 where id=$2', [lic.id, slot.id])
      if (i.earning) await db.query("insert into ledger (seller_id,kind,amount,order_item_id,available_at) values ($1,'sale',$2,$3, now() + $4::int * interval '1 day')", [i.seller_id, i.earning, i.id, cfg.refundDays])
      await db.query('update products set sold=sold+$2 where id=$1', [i.product_id, i.qty])
      if (job) await notify(db, i.seller_user, `Paid in full: ${i.name}`, `${order.number} is complete. You earn ${inr(i.earning)}.`, `/seller/orders/${order.number}`)
      else await notify(db, i.seller_user, `You sold ${i.name}`, key ? `${i.plan_name} plan, you earn ${inr(i.earning)}` : 'No licence keys left. Send this buyer a key now.', key ? '/seller/orders' : '/seller/orders?show=keys')
      await db.query('delete from cart_items where owner=$1 and plan_id=$2', [`u:${order.user_id}`, i.plan_id])
    }
    if (order.coupon_id) await db.query('update coupons set used=used+1 where id=$1', [order.coupon_id])
    await notify(db, order.user_id, 'Order confirmed', job ? `${order.number}: everything the maker delivered is unlocked.` : `${order.number}: your software is ready in your library.`, `/orders/${order.number}`)
    mails.push([user.email, `Order ${order.number} confirmed`, `Hi ${user.name},\n\nThanks for your order of ${inr(order.total)}:\n${items.map((i) => `• ${i.title} (${i.plan_name})`).join('\n')}\n\n${job ? `Your files: ${appUrl()}/orders/${order.number}` : `Licence keys and downloads: ${appUrl()}/library`}\nInvoice: ${appUrl()}/orders/${order.number}/invoice`])
    return done
  })
  for (const m of mails) void mail(...m)
  return res
}

/** Checks a Razorpay payment with Razorpay itself, captures it if needed, then settles. */
export async function settleRazorpay(rzpOrderId: string, paymentId: string) {
  let p = await rzp.fetchPayment(paymentId)
  if (p.order_id !== rzpOrderId || p.currency !== 'INR') throw new Oops('This payment does not belong to this order.')
  if (p.status === 'authorized') p = await rzp.capture(p.id, p.amount)
  if (p.status !== 'captured') throw new Oops('Your bank has not confirmed this payment yet. We will update the order as soon as it does.')
  return settle({ rzpOrderId, rzpPaymentId: p.id, amount: p.amount })
}

/* ---------- Refunds ---------- */
export async function approveRefund(itemId: number, adminId: number) {
  const i = await one(`update order_items i set status='refunding' from orders o where o.id=i.order_id and i.id=$1 and i.status in ('refund_requested','refunding') returning i.*, o.number, o.user_id`, [itemId])
  if (!i) throw new Oops('This refund was already handled.')
  // A made-to-order purchase was paid in two parts, so each part is refunded to its own payment.
  const ps = await q("select * from payments where purpose in ('order','advance','balance') and ref_id=$1 and status='paid' order by id", [i.order_id])
  let refundId = 'demo'
  try {
    for (const p of ps) if (p.mode === 'razorpay') refundId = (await (p.purpose === 'order' ? rzp.refund(p.rzp_payment_id, i.total, `refund-item-${i.id}`) : rzp.refund(p.rzp_payment_id, p.amount, `refund-item-${i.id}-${p.purpose}`))).id
  } catch (e) {
    await q("update order_items set status='refund_requested', refund_note=$2 where id=$1", [i.id, (e as Error).message.slice(0, 300)])
    throw new Oops((e as Error).message)
  }
  await tx(async (db) => {
    // "refunding" can be retried after a crash: Razorpay's idempotency key stops a second refund, and this guard stops double bookkeeping.
    if (!(await db.query("update order_items set status='refunded', refund_id=$2, refunded_at=now(), refund_note=null where id=$1 and status='refunding' returning id", [i.id, refundId])).rows.length) return
    await db.query("update licenses set status='revoked' where order_item_id=$1", [i.id])
    await db.query("insert into ledger (seller_id,kind,amount,order_item_id,available_at) select seller_id,'refund',-amount,order_item_id,available_at from ledger where kind='sale' and order_item_id=$1 on conflict do nothing", [i.id])
    await db.query("update products set sold=greatest(0,sold-$2) where id=$1", [i.product_id, i.qty])
    await db.query("update orders set status = case when exists (select 1 from order_items where order_id=$1 and status<>'refunded') then 'partial_refund' else 'refunded' end where id=$1", [i.order_id])
    await notify(db, i.user_id, 'Refund approved', `${inr(i.total)} for ${i.title} is on its way back to you. Banks usually take 5 to 7 working days.`, `/orders/${i.number}`)
    const s = (await db.query('select user_id from sellers where id=$1', [i.seller_id])).rows[0]
    await notify(db, s.user_id, 'A sale was refunded', `${i.title}, order ${i.number}`, '/seller/orders')
  })
  await audit(adminId, 'Approved refund', i.number, `${i.title}, ${inr(i.total)}`)
}

/* ---------- Made-to-order ---------- */
/** Stops an order before it is finished. The advance goes back to the buyer, or to the maker when an admin decides so. */
export async function cancelJob(orderId: number, from: string[], reason: string, keep = false) {
  const due = await tx(async (db) => {
    const o = (await db.query('select * from orders where id=$1 for update', [orderId])).rows[0]
    const pr = (await db.query('select * from projects where order_id=$1 for update', [orderId])).rows[0]
    if (!pr || !from.includes(pr.stage)) throw new Oops('This order can no longer be cancelled here.')
    const paid = Boolean(pr.advance_paid_at) && pr.advance > 0
    await db.query("update projects set stage='cancelled', cancel_reason=$2, refund=$3, updated_at=now() where order_id=$1", [orderId, reason, !paid ? 'none' : keep ? 'kept' : 'due'])
    await db.query("update orders set status='cancelled' where id=$1", [orderId])
    const i = (await db.query('select i.*, s.user_id seller_user from order_items i join sellers s on s.id=i.seller_id where i.order_id=$1', [orderId])).rows[0]
    if (paid && keep) {
      const earn = pr.advance - (i.total ? Math.round((pr.advance * i.commission) / i.total) : 0)
      await db.query("insert into ledger (seller_id,kind,amount,order_item_id) values ($1,'sale',$2,$3) on conflict do nothing", [i.seller_id, earn, i.id])
    }
    await notify(db, o.user_id, 'Order cancelled', `${i.title}: ${reason}`.slice(0, 300), `/orders/${o.number}`)
    if (pr.advance_paid_at) await notify(db, i.seller_user, 'Order cancelled', `${i.title}: ${reason}`.slice(0, 300), `/seller/orders/${o.number}`)
    return paid && !keep
  })
  return due ? refundAdvance(orderId) : true
}
/** Safe to retry: Razorpay's idempotency key stops a second refund. */
export async function refundAdvance(orderId: number) {
  const p = await one("select p.*, o.number, o.user_id buyer from payments p join orders o on o.id=p.ref_id join projects pr on pr.order_id=o.id where p.purpose='advance' and p.ref_id=$1 and p.status='paid' and pr.refund='due'", [orderId])
  if (!p) throw new Oops('There is no advance to refund here.')
  try {
    const id = p.mode === 'razorpay' ? (await rzp.refund(p.rzp_payment_id, p.amount, `refund-advance-${orderId}`)).id : 'demo'
    if ((await q("update projects set refund='sent', refund_id=$2 where order_id=$1 and refund='due' returning 1 x", [orderId, id])).length)
      await notify(pool() as unknown as Db, p.buyer, 'Advance refunded', `${inr(p.amount)} is on its way back to you. Banks usually take 5 to 7 working days.`, `/orders/${p.number}`)
    return true
  } catch (e) {
    console.error('advance refund', p.number, (e as Error).message)
    await tellAdmins(pool() as unknown as Db, 'Advance refund failed', `${p.number}: ${(e as Error).message}`.slice(0, 300), `/orders/${p.number}`)
    return false
  }
}

/* ---------- Seller balance ---------- */
export async function balance(sellerId: number, db: Db = pool() as unknown as Db) {
  const r = (await db.query(`select coalesce(sum(amount) filter (where available_at<=now()),0) available, coalesce(sum(amount) filter (where available_at>now()),0) pending,
    coalesce(sum(amount) filter (where kind in ('sale','refund')),0) earned, coalesce(-sum(amount) filter (where kind in ('payout','payout_reversal')),0) paid from ledger where seller_id=$1`, [sellerId])).rows[0]
  return r as { available: number; pending: number; earned: number; paid: number }
}
export async function requestPayout(sellerId: number, amount: number) {
  const cfg = await settings()
  if (amount < cfg.minPayout) throw new Oops(`The smallest payout is ${inr(cfg.minPayout)}.`)
  await tx(async (db) => {
    const s = (await db.query('select id,status,store_name from sellers where id=$1 for update', [sellerId])).rows[0]
    if (s.status !== 'approved') throw new Oops('Payouts open once your store is approved.')
    const acc = (await db.query('select * from payout_accounts where seller_id=$1', [sellerId])).rows[0]
    if (!acc) throw new Oops('Add your bank account or UPI ID first.')
    if (amount > (await balance(sellerId, db)).available) throw new Oops('That is more than your available balance.')
    const dest = acc.method === 'upi' ? `UPI ${acc.upi}` : `${acc.bank || 'Bank'} ••${acc.last4} (${acc.ifsc})`
    const p = (await db.query('insert into payouts (seller_id,amount,destination) values ($1,$2,$3) returning id', [sellerId, amount, dest])).rows[0]
    await db.query("insert into ledger (seller_id,kind,amount,payout_id) values ($1,'payout',$2,$3)", [sellerId, -amount, p.id])
    await tellAdmins(db, 'Payout requested', `${s.store_name} asked for ${inr(amount)}`, '/developer/payouts')
  })
}
