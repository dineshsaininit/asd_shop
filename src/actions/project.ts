'use server'
import { cookies } from 'next/headers'
import { GSTIN, int, run, str, url } from '@/lib/act'
import { getUser, limited, needAdmin, needSeller, needUser, type User } from '@/lib/auth'
import { audit, cancelJob, findCoupon, notify, Oops, placeOrder, planLine, refundAdvance } from '@/lib/commerce'
import { one, pool, q, tx, type Db } from '@/lib/db'
import { mail } from '@/lib/mail'
import { appUrl } from '@/lib/settings'

const db = () => pool() as unknown as Db
const date = (fd: FormData, k: string, label: string) => {
  const v = str(fd, k, { max: 10 })
  if (!v) return null
  if (!/^20\d\d-\d\d-\d\d$/.test(v) || Number.isNaN(+new Date(v))) throw new Oops(`${label} is not a valid date.`)
  if (v < new Date(Date.now() + 19800_000).toISOString().slice(0, 10)) throw new Oops(`${label} can't be in the past.`)
  return v
}
const job = (number: string) => one(`select pr.*, o.number, o.user_id, i.title, s.user_id seller_user, u.email, u.name buyer from projects pr join orders o on o.id=pr.order_id
  join order_items i on i.order_id=o.id join sellers s on s.id=pr.seller_id join users u on u.id=o.user_id where o.number=$1`, [String(number)])
async function sellerJob(number: string) {
  const u = await needSeller(), j = await job(number)
  if (!j || j.seller_id !== u.sellerId || !j.advance_paid_at) throw new Oops('Order not found.')
  return j
}

export async function startOrder(planId: number, fd: FormData) {
  return run(async () => {
    const u = await needUser(`/start/${int(planId)}`)
    if (limited(`co:${u.id}`, 20, 600_000)) throw new Oops('Too many attempts. Please wait a few minutes.')
    const brief = str(fd, 'brief', { min: 20, max: 6000, label: 'Your description' }), needBy = date(fd, 'need_by', 'The date you need it by')
    const gstin = str(fd, 'gstin', { max: 15 }).toUpperCase()
    if (gstin && !GSTIN.test(gstin)) throw new Oops('That GSTIN is not valid. Leave it empty if you do not have one.')
    const billing = {
      name: str(fd, 'name', { min: 2, max: 80, label: 'Name' }), email: u.email,
      phone: str(fd, 'phone', { min: 10, max: 15, label: 'Mobile number', re: /^\+?[\d\s-]{10,15}$/, hint: 'Enter a 10-digit mobile number.' }),
      company: str(fd, 'company', { max: 120 }), gstin, state: str(fd, 'state', { min: 2, max: 60, label: 'State' }),
    }
    const files = [...new Set(str(fd, 'files', { max: 400 }).split(',').filter(Boolean))].slice(0, 5)
    const lines = await planLine(int(planId)), jar = await cookies()
    if (!lines.length) throw new Oops('This plan is no longer available.')
    const out = await placeOrder(u, lines, jar.get('as_coupon')?.value ?? null, billing, { brief, needBy, files })
    await q("update users set phone=coalesce(phone,$2), company=coalesce(company,nullif($3,'')), gstin=coalesce(gstin,nullif($4,'')), state=coalesce(state,$5) where id=$1", [u.id, billing.phone, billing.company, billing.gstin, billing.state])
    jar.delete('as_coupon')
    return { data: { ...out, name: billing.name, email: u.email, phone: billing.phone } }
  })
}
export async function useCode(planId: number, fd: FormData) {
  return run(async () => {
    const c = await findCoupon(str(fd, 'code', { min: 1, max: 30, label: 'Coupon code' }), await planLine(int(planId)), (await getUser())?.id ?? null)
    ;(await cookies()).set('as_coupon', c.code, { path: '/', maxAge: 86400, sameSite: 'lax', httpOnly: true })
    return { ok: `${c.code} applied` }
  })
}

export async function acceptJob(number: string, fd: FormData) {
  return run(async () => {
    const j = await sellerJob(number), due = date(fd, 'due_on', 'The delivery date')
    if (!due) throw new Oops('Choose the date you will deliver by.')
    if (!(await one("update projects set stage='building', due_on=$2, updated_at=now() where order_id=$1 and stage='new' returning 1 x", [j.order_id, due]))) throw new Oops('This order was already handled.')
    await notify(db(), j.user_id, 'Your order was accepted', `${j.title}: the maker has started work.`, `/orders/${j.number}`)
    return { ok: 'Accepted. The buyer has been told.' }
  })
}
export async function deliverJob(number: string, fd: FormData) {
  return run(async () => {
    const j = await sellerJob(number), note = str(fd, 'note', { min: 5, max: 2000, label: 'Message to the buyer' })
    const preview = url(fd, 'preview_url', 'Preview link'), link = url(fd, 'url', 'Private link'), details = str(fd, 'details', { max: 4000, label: 'Access details' }), file = str(fd, 'file_id', { max: 60 })
    if (!file && !link && !details) throw new Oops('Add the product: upload a file, paste a link or write the access details.')
    if (file && !(await one("select 1 x from files where id=$1 and seller_id=$2 and kind='build'", [file, j.seller_id]))) throw new Oops('The upload was not found. Please try again.')
    await tx(async (d) => {
      const s = (await d.query('select stage from projects where order_id=$1 for update', [j.order_id])).rows[0].stage
      if (!['building', 'delivered', 'done'].includes(s)) throw new Oops(s === 'new' ? 'Accept the order first.' : 'This order is closed.')
      await d.query('insert into deliveries (order_id,note,preview_url,file_id,url,details) values ($1,$2,$3,$4,$5,$6)', [j.order_id, note, preview, file || null, link, details || null])
      if (s !== 'done') await d.query("update projects set stage='delivered', updated_at=now() where order_id=$1", [j.order_id])
      await notify(d, j.user_id, s === 'done' ? 'The maker sent an update' : 'Your order is ready', s === 'done' ? j.title : `${j.title}: check it and pay the balance to unlock it.`, `/orders/${j.number}`)
    })
    void mail(j.email, `${j.title} is ready`, `Hi ${j.buyer},\n\nThe maker delivered your order ${j.number}. Check it here:\n${appUrl()}/orders/${j.number}`)
    return { ok: 'Delivered. The buyer has been told.' }
  })
}
export async function askChanges(number: string, fd: FormData) {
  return run(async () => {
    const u = await needUser('/orders'), j = await job(number), body = str(fd, 'note', { min: 5, max: 3000, label: 'What to change' })
    if (!j || j.user_id !== u.id) throw new Oops('Order not found.')
    await tx(async (d) => {
      if (!(await d.query("update projects set stage='building', updated_at=now() where order_id=$1 and stage='delivered' returning 1 x", [j.order_id])).rows.length) throw new Oops('You can ask for changes after the maker delivers and before you pay the balance.')
      await d.query('with c as (update chats set last_at=now(), user_seen=now() where order_id=$1 returning id) insert into messages (chat_id,user_id,body) select id,$2,$3 from c', [j.order_id, u.id, `Changes needed: ${body}`])
      await notify(d, j.seller_user, 'The buyer asked for changes', `${j.title}: ${body}`.slice(0, 200), `/seller/orders/${j.number}`)
    })
    return { ok: 'Sent to the maker' }
  })
}
export async function cancelOrder(number: string, fd: FormData) {
  return run(async () => {
    const u = await needUser('/orders'), j = await job(number), why = str(fd, 'note', { min: 5, max: 500, label: 'Reason' })
    if (!j) throw new Oops('Order not found.')
    // Once work has started a buyer can't cancel alone; the maker or an admin can.
    const from = j.user_id === u.id ? ['advance_due', 'new'] : j.seller_user === u.id && j.advance_paid_at ? ['new', 'building'] : null
    if (!from) throw new Oops('Order not found.')
    const sent = await cancelJob(j.order_id, from, why)
    return { ok: !j.advance_paid_at || !j.advance ? 'Order cancelled' : sent ? 'Cancelled. The advance is going back to the buyer.' : 'Cancelled. Our team will complete the refund of the advance.' }
  })
}
export async function adminCancel(number: string, keep: boolean, fd: FormData) {
  return run(async () => {
    const a = await needAdmin(), j = await job(number), why = str(fd, 'note', { min: 5, max: 500, label: 'Reason' })
    if (!j) throw new Oops('Order not found.')
    if (keep && !['building', 'delivered'].includes(j.stage)) throw new Oops('The maker can only be paid the advance after accepting the order.')
    const sent = await cancelJob(j.order_id, ['advance_due', 'new', 'building', 'delivered'], why, keep === true)
    await audit(a.id, keep ? 'Cancelled order, advance to seller' : 'Cancelled order, advance refunded', j.number, why)
    return sent ? { ok: 'Order cancelled' } : { error: 'Cancelled, but Razorpay did not accept the refund. Use “Retry refund”.' }
  })
}
export async function retryRefund(number: string) {
  return run(async () => {
    const a = await needAdmin(), j = await job(number)
    if (!j || !(await refundAdvance(j.order_id))) throw new Oops('Razorpay did not accept the refund. Check the payment in the Razorpay dashboard.')
    await audit(a.id, 'Refunded advance', j.number)
    return { ok: 'Refund sent' }
  })
}

/* ---------- Chat ---------- */
const chatFor = async (id: number, u: User) => {
  const c = await one(`select c.*, s.user_id seller_user, s.store_name, o.number, p.name product, pr.advance_paid_at from chats c join sellers s on s.id=c.seller_id join products p on p.id=c.product_id
    left join orders o on o.id=c.order_id left join projects pr on pr.order_id=c.order_id where c.id=$1`, [int(id)])
  if (!c || (u.role !== 'admin' && c.user_id !== u.id && !(c.seller_user === u.id && (!c.order_id || c.advance_paid_at)))) throw new Oops('Chat not found.')
  return c
}
export async function openChat(productId: number) {
  return run(async () => {
    const u = await getUser()
    const p = await one("select p.id,p.slug,p.seller_id,s.user_id from products p join sellers s on s.id=p.seller_id where p.id=$1 and p.status='live' and s.status='approved'", [int(productId)])
    if (!p) throw new Oops('Product not found.')
    if (!u) return { go: `/login?next=/p/${p.slug}` }
    if (p.user_id === u.id) throw new Oops('This is your own product.')
    const c = await one('insert into chats (user_id,seller_id,product_id) values ($1,$2,$3) on conflict (user_id,product_id) where order_id is null do update set user_seen=now() returning id', [u.id, p.seller_id, p.id])
    return { go: `/messages/${c!.id}` }
  })
}
export async function sendMessage(chatId: number, fd: FormData) {
  return run(async () => {
    const u = await needUser('/messages'), c = await chatFor(chatId, u), body = str(fd, 'body', { max: 4000, label: 'Message' }), file = str(fd, 'file_id', { max: 60 })
    if (!body && !file) throw new Oops('Write a message or attach a file.')
    if (limited(`msg:${u.id}`, 40, 60_000)) throw new Oops('You are sending messages too fast. Please wait a moment.')
    if (file && !(await one("select 1 x from files where id=$1 and user_id=$2 and kind='chat'", [file, u.id]))) throw new Oops('The attachment was not found. Please add it again.')
    const buyer = c.user_id === u.id, maker = c.seller_user === u.id
    await tx(async (d) => {
      await d.query('insert into messages (chat_id,user_id,body,file_id) values ($1,$2,$3,$4)', [c.id, u.id, body, file || null])
      await d.query(`update chats set last_at=now()${buyer ? ', user_seen=now()' : maker ? ', seller_seen=now()' : ''} where id=$1`, [c.id])
      const tell = (to: number, href: string) => d.query('insert into notifications (user_id,title,body,href) select $1,$2,$3,$4 where not exists (select 1 from notifications where user_id=$1 and title=$2 and href=$4 and not read)',
        [to, `New message about ${c.product}`, body.slice(0, 120) || 'Sent a file', href])
      if (!buyer) await tell(c.user_id, c.number ? `/orders/${c.number}` : `/messages/${c.id}`)
      if (!maker && (!c.order_id || c.advance_paid_at)) await tell(c.seller_user, c.number ? `/seller/orders/${c.number}` : `/seller/messages/${c.id}`)
    })
  })
}
