'use server'
import { cookies } from 'next/headers'
import { GSTIN, int, run, str } from '@/lib/act'
import { cartOwner, getUser, limited, needUser } from '@/lib/auth'
import { cartLines, findCoupon, notify, Oops, placeOrder, resumeOrder, sellerFeePayment, settle, settleRazorpay, tellAdmins } from '@/lib/commerce'
import { one, pool, q, tx, type Db } from '@/lib/db'
import { checkoutSigOk, demoPay } from '@/lib/razorpay'
import { settings } from '@/lib/settings'

const db = () => pool() as unknown as Db

export async function addToCart(planId: number, buyNow = false) {
  return run(async () => {
    const pl = await one("select pl.id, p.name, s.user_id from plans pl join products p on p.id=pl.product_id join sellers s on s.id=p.seller_id where pl.id=$1 and pl.active and not p.custom and p.status='live' and s.status='approved'", [int(planId)])
    if (!pl) throw new Oops('This plan is no longer available.')
    if (pl.user_id === (await getUser())?.id) throw new Oops("This is your own product, so you can't buy it.")
    const owner = await cartOwner(true)
    await q('insert into cart_items (owner,plan_id) values ($1,$2) on conflict (owner,plan_id) do update set qty=least(cart_items.qty+$3,50)', [owner, pl.id, buyNow ? 0 : 1])
    return buyNow ? { go: '/checkout' } : { ok: `${pl.name} is in your cart` }
  })
}
export async function setQty(planId: number, qty: number) {
  return run(async () => {
    const owner = await cartOwner(), n = int(qty, 0, 50, 'Quantity')
    if (n === 0) await q('delete from cart_items where owner=$1 and plan_id=$2', [owner, int(planId)])
    else await q('update cart_items set qty=$3 where owner=$1 and plan_id=$2', [owner, int(planId), n])
  })
}
export async function toggleWish(productId: number) {
  return run(async () => {
    const u = await getUser()
    if (!u) return { error: 'Sign in to save things to your wishlist.', go: '/login' }
    const d = await one('delete from wishlist where user_id=$1 and product_id=$2 returning 1 x', [u.id, int(productId)])
    if (d) return { ok: 'Removed from wishlist' }
    await q('insert into wishlist (user_id,product_id) values ($1,$2) on conflict do nothing', [u.id, productId])
    return { ok: 'Saved to wishlist' }
  })
}
export async function applyCoupon(fd: FormData) {
  return run(async () => {
    const code = str(fd, 'code', { min: 1, max: 30, label: 'Coupon code' }).toUpperCase()
    const c = await findCoupon(code, await cartLines(await cartOwner()), (await getUser())?.id ?? null)
    ;(await cookies()).set('as_coupon', c.code, { path: '/', maxAge: 86400, sameSite: 'lax', httpOnly: true })
    return { ok: `${c.code} applied` }
  })
}
export async function dropCoupon() {
  return run(async () => { (await cookies()).delete('as_coupon'); return { ok: 'Coupon removed' } })
}

export async function checkout(fd: FormData) {
  return run(async () => {
    const u = await needUser('/checkout')
    if (limited(`co:${u.id}`, 20, 600_000)) throw new Oops('Too many attempts. Please wait a few minutes.')
    const gstin = str(fd, 'gstin', { max: 15 }).toUpperCase()
    if (gstin && !GSTIN.test(gstin)) throw new Oops('That GSTIN is not valid. Leave it empty if you do not have one.')
    const billing = {
      name: str(fd, 'name', { min: 2, max: 80, label: 'Name' }), email: u.email,
      phone: str(fd, 'phone', { min: 10, max: 15, label: 'Mobile number', re: /^\+?[\d\s-]{10,15}$/, hint: 'Enter a 10-digit mobile number.' }),
      company: str(fd, 'company', { max: 120 }), gstin, state: str(fd, 'state', { min: 2, max: 60, label: 'State' }),
    }
    const jar = await cookies()
    const out = await placeOrder(u, await cartLines(`u:${u.id}`), jar.get('as_coupon')?.value ?? null, billing)
    await q("update users set phone=coalesce(phone,$2), company=coalesce(company,nullif($3,'')), gstin=coalesce(gstin,nullif($4,'')), state=coalesce(state,$5) where id=$1", [u.id, billing.phone, billing.company, billing.gstin, billing.state])
    jar.delete('as_coupon')
    return { data: { ...out, name: billing.name, email: u.email, phone: billing.phone } }
  })
}
export async function payAgain(number: string) {
  return run(async () => {
    const u = await needUser('/orders')
    return { data: { number: String(number), pay: await resumeOrder(u.id, String(number)), name: u.name, email: u.email, phone: u.phone ?? '' } }
  })
}
export async function payFee() {
  return run(async () => {
    const u = await needUser('/sell')
    return { data: { number: null, pay: await sellerFeePayment(u.id), name: u.name, email: u.email, phone: u.phone ?? '' } }
  })
}
const landing = (r: { purpose: string; number?: string }) => (r.number ? `/orders/${r.number}?new=1` : '/seller?welcome=1')

/** Called by the browser after Razorpay Checkout succeeds. The signature proves it came from Razorpay. */
export async function confirmRazorpay(r: { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string }) {
  return run(async () => {
    const u = await needUser()
    const oid = String(r?.razorpay_order_id), pid = String(r?.razorpay_payment_id)
    if (!checkoutSigOk(oid, pid, String(r?.razorpay_signature))) throw new Oops('We could not verify this payment. If money was taken, the order will update by itself in a few minutes.')
    if (!(await one('select 1 x from payments where rzp_order_id=$1 and user_id=$2', [oid, u.id]))) throw new Oops('Payment not found.')
    return { ok: 'Payment received', go: landing(await settleRazorpay(oid, pid)) }
  })
}
/** Practice payment. Only works when DEMO_PAYMENTS=on and no Razorpay keys are set. */
export async function confirmDemo(paymentId: number) {
  return run(async () => {
    const u = await needUser()
    if (!demoPay()) throw new Oops('Practice payments are switched off.')
    const p = await one("select * from payments where id=$1 and user_id=$2 and mode='demo'", [int(paymentId), u.id])
    if (!p) throw new Oops('Payment not found.')
    return { ok: 'Practice payment complete', go: landing(await settle({ paymentId: p.id, amount: p.amount })) }
  })
}

export async function askRefund(itemId: number, fd: FormData) {
  return run(async () => {
    const u = await needUser('/orders'), cfg = await settings(), reason = str(fd, 'reason', { min: 10, max: 600, label: 'Reason' })
    const i = await one(`update order_items i set status='refund_requested', refund_reason=$3, refund_note=null from orders o where o.id=i.order_id and i.id=$1 and o.user_id=$2 and i.status='active' and i.total>0
      and o.paid_at > now() - $4::int * interval '1 day' returning i.title, i.seller_id, o.number`, [int(itemId), u.id, reason, cfg.refundDays])
    if (!i) throw new Oops('This item can no longer be refunded.')
    await tellAdmins(db(), 'Refund requested', `${i.title}, order ${i.number}`, '/developer/refunds')
    const s = await one('select user_id from sellers where id=$1', [i.seller_id])
    await notify(db(), s!.user_id, 'A buyer asked for a refund', `${i.title}: ${reason.slice(0, 120)}`, '/seller/orders')
    return { ok: 'Refund requested. We will reply soon.' }
  })
}
export async function writeReview(productId: number, fd: FormData) {
  return run(async () => {
    const u = await needUser(), pid = int(productId), rating = int(fd.get('rating'), 1, 5, 'Star rating')
    if (!(await one("select 1 x from order_items i join orders o on o.id=i.order_id where o.user_id=$1 and i.product_id=$2 and i.status in ('active','refund_requested')", [u.id, pid]))) throw new Oops('Only people who bought this can review it.')
    await tx(async (d) => {
      await d.query('insert into reviews (product_id,user_id,rating,title,body) values ($1,$2,$3,$4,$5) on conflict (product_id,user_id) do update set rating=$3,title=$4,body=$5,created_at=now()',
        [pid, u.id, rating, str(fd, 'title', { max: 100, label: 'Title' }), str(fd, 'body', { min: 10, max: 2000, label: 'Review' })])
      await d.query('update products p set rating_avg=coalesce(r.a,0), rating_count=r.n from (select avg(rating)::real a, count(*)::int n from reviews where product_id=$1 and not hidden) r where p.id=$1', [pid])
      const s = (await d.query('select s.user_id,p.name from products p join sellers s on s.id=p.seller_id where p.id=$1', [pid])).rows[0]
      await notify(d, s.user_id, `New ${rating}-star review`, s.name, '/seller/feedback')
    })
    return { ok: 'Thanks, your review is live' }
  })
}
export async function askQuestion(productId: number, fd: FormData) {
  return run(async () => {
    const u = await needUser(), body = str(fd, 'body', { min: 8, max: 500, label: 'Question' })
    if (limited(`qa:${u.id}`, 10, 3600_000)) throw new Oops('You have asked many questions. Please wait a little.')
    const s = await one("select s.user_id,p.name from products p join sellers s on s.id=p.seller_id where p.id=$1 and p.status='live'", [int(productId)])
    if (!s) throw new Oops('Product not found.')
    await q('insert into questions (product_id,user_id,body) values ($1,$2,$3)', [productId, u.id, body])
    await notify(db(), s.user_id, `Question about ${s.name}`, body.slice(0, 120), '/seller/feedback')
    return { ok: 'Question sent to the seller' }
  })
}
export async function releaseDevice(activationId: number) {
  return run(async () => {
    const u = await needUser()
    await q('delete from activations a using licenses l where l.id=a.license_id and a.id=$1 and l.user_id=$2', [int(activationId), u.id])
    return { ok: 'Device removed. That seat is free again.' }
  })
}
