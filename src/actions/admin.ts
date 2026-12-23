'use server'
import { EMAIL, int, rupees, run, str } from '@/lib/act'
import { needAdmin } from '@/lib/auth'
import { approveRefund, audit, notify, Oops } from '@/lib/commerce'
import { createCoupon } from '@/lib/coupons'
import { sha, token, unseal } from '@/lib/crypto'
import { forget, one, pool, q, tx, type Db } from '@/lib/db'
import { inr, slugify } from '@/lib/format'
import { appUrl } from '@/lib/settings'

const db = () => pool() as unknown as Db

export async function setSeller(id: number, to: 'approved' | 'rejected' | 'suspended', fd?: FormData) {
  return run(async () => {
    const a = await needAdmin(), note = fd ? str(fd, 'note', { max: 500 }) : ''
    if (!['approved', 'rejected', 'suspended'].includes(to)) throw new Oops('Unknown status.')
    if (to !== 'approved' && note.length < 5) throw new Oops('Tell the seller why.')
    const s = await one("update sellers set status=$2, status_note=nullif($3,'') where id=$1 and status<>'unpaid' returning user_id,store_name", [int(id), to, note])
    if (!s) throw new Oops('This store has not paid the registration fee yet.')
    await notify(db(), s.user_id, { approved: 'Your store is approved', rejected: 'Your store needs changes', suspended: 'Your store is suspended' }[to], note || 'You can start selling now.', '/seller')
    await audit(a.id, `Store ${to}`, s.store_name, note)
    return { ok: `${s.store_name} ${to}` }
  })
}
export async function setCommission(id: number, fd: FormData) {
  return run(async () => {
    const a = await needAdmin(), v = str(fd, 'pct'), pct = v ? Number(v) : null
    if (pct !== null && !(pct >= 0 && pct <= 100)) throw new Oops('Commission must be between 0 and 100%.')
    const s = await one('update sellers set commission_bps=$2 where id=$1 returning store_name', [int(id), pct === null ? null : Math.round(pct * 100)])
    await audit(a.id, 'Set commission', s?.store_name, pct === null ? 'Standard rate' : `${pct}%`)
    return { ok: 'Commission saved for new orders' }
  })
}
export async function setProduct(id: number, to: 'live' | 'rejected' | 'archived', fd?: FormData) {
  return run(async () => {
    const a = await needAdmin(), note = fd ? str(fd, 'note', { max: 500 }) : ''
    if (!['live', 'rejected', 'archived'].includes(to)) throw new Oops('Unknown status.')
    if (to === 'rejected' && note.length < 5) throw new Oops('Tell the seller what to fix.')
    const p = await one("update products p set status=$2, status_note=nullif($3,''), published_at=case when $2='live' then coalesce(published_at,now()) else published_at end from sellers s where s.id=p.seller_id and p.id=$1 returning p.name,s.user_id", [int(id), to, note])
    if (!p) throw new Oops('Product not found.')
    await notify(db(), p.user_id, `${p.name} ${{ live: 'is live', rejected: 'needs changes', archived: 'was taken down' }[to]}`, note, `/seller/products/${id}`)
    await audit(a.id, `Product ${to}`, p.name, note)
    return { ok: `${p.name}: ${to}` }
  })
}
export async function toggleFeatured(id: number) {
  return run(async () => {
    const a = await needAdmin(), p = await one('update products set featured=not featured where id=$1 returning name,featured', [int(id)])
    await audit(a.id, p!.featured ? 'Featured on home page' : 'Removed from home page', p!.name)
    return { ok: p!.featured ? 'Now featured on the home page' : 'Removed from the home page' }
  })
}
export async function refundApprove(itemId: number) {
  return run(async () => { const a = await needAdmin(); await approveRefund(int(itemId), a.id); return { ok: 'Refund sent' } })
}
export async function refundReject(itemId: number, fd: FormData) {
  return run(async () => {
    const a = await needAdmin(), note = str(fd, 'note', { min: 5, max: 500, label: 'Reason' })
    const i = await one("update order_items i set status='active', refund_note=$2 from orders o where o.id=i.order_id and i.id=$1 and i.status='refund_requested' returning i.title,o.number,o.user_id", [int(itemId), note])
    if (!i) throw new Oops('This refund was already handled.')
    await notify(db(), i.user_id, 'Refund not approved', `${i.title}: ${note}`, `/orders/${i.number}`)
    await audit(a.id, 'Declined refund', i.number, note)
    return { ok: 'Refund declined' }
  })
}
export async function payoutPaid(id: number, fd: FormData) {
  return run(async () => {
    const a = await needAdmin(), ref = str(fd, 'reference', { min: 4, max: 60, label: 'Bank reference (UTR)' })
    const p = await one("update payouts p set status='paid', reference=$2, processed_at=now() from sellers s where s.id=p.seller_id and p.id=$1 and p.status='requested' returning p.amount,s.user_id,s.store_name", [int(id), ref])
    if (!p) throw new Oops('This payout was already handled.')
    await notify(db(), p.user_id, `${inr(p.amount)} paid out`, `Bank reference ${ref}`, '/seller/payouts')
    await audit(a.id, 'Marked payout paid', p.store_name, `${inr(p.amount)}, ref ${ref}`)
    return { ok: 'Payout marked as paid' }
  })
}
export async function payoutReject(id: number, fd: FormData) {
  return run(async () => {
    const a = await needAdmin(), note = str(fd, 'note', { min: 5, max: 500, label: 'Reason' })
    const p = await tx(async (d) => {
      const r = (await d.query("update payouts p set status='rejected', note=$2, processed_at=now() from sellers s where s.id=p.seller_id and p.id=$1 and p.status='requested' returning p.*,s.user_id,s.store_name", [int(id), note])).rows[0]
      if (!r) throw new Oops('This payout was already handled.')
      await d.query("insert into ledger (seller_id,kind,amount,payout_id) values ($1,'payout_reversal',$2,$3)", [r.seller_id, r.amount, r.id])
      await notify(d, r.user_id, 'Payout returned to your balance', note, '/seller/payouts')
      return r
    })
    await audit(a.id, 'Rejected payout', p.store_name, note)
    return { ok: 'Payout rejected, money returned to the seller balance' }
  })
}
export async function revealAccount(sellerId: number) {
  return run(async () => {
    const a = await needAdmin(), x = await one('select p.*, s.store_name from payout_accounts p join sellers s on s.id=p.seller_id where seller_id=$1', [int(sellerId)])
    if (!x) throw new Oops('No payout account saved.')
    await audit(a.id, 'Viewed bank details', x.store_name)
    return { data: x.method === 'upi' ? `${x.holder} · ${x.upi}` : `${x.holder} · ${x.bank} · A/c ${unseal(x.account_enc)} · ${x.ifsc}` }
  })
}
export async function setUser(id: number, to: 'active' | 'suspended') {
  return run(async () => {
    const a = await needAdmin()
    if (to !== 'active' && to !== 'suspended') throw new Oops('Unknown status.')
    if (int(id) === a.id) throw new Oops("You can't suspend yourself.")
    const u = await one('update users set status=$2 where id=$1 returning email', [id, to])
    if (to === 'suspended') await q('delete from sessions where user_id=$1', [id])
    await audit(a.id, `Account ${to}`, u?.email)
    return { ok: `${u?.email} ${to}` }
  })
}
export async function setRole(id: number, to: 'user' | 'admin') {
  return run(async () => {
    const a = await needAdmin()
    if (to !== 'user' && to !== 'admin') throw new Oops('Unknown role.')
    if (int(id) === a.id) throw new Oops("You can't change your own role.")
    const u = await one('update users set role=$2 where id=$1 returning email', [id, to])
    await audit(a.id, to === 'admin' ? 'Made admin' : 'Removed admin', u?.email)
    return { ok: 'Role updated' }
  })
}
export async function resetLink(id: number) {
  return run(async () => {
    const a = await needAdmin(), u = await one('select id,email from users where id=$1', [int(id)])
    if (!u) throw new Oops('User not found.')
    const t = token()
    await q("insert into password_resets values ($1,$2, now()+interval '1 day')", [sha(t), u.id])
    await audit(a.id, 'Created password reset link', u.email)
    return { data: `${appUrl()}/reset?token=${t}` }
  })
}
export async function saveCategory(id: number | null, fd: FormData) {
  return run(async () => {
    const a = await needAdmin(), name = str(fd, 'name', { min: 2, max: 40, label: 'Name' })
    const v = [name, str(fd, 'blurb', { max: 60 }), str(fd, 'icon', { max: 20 }) || 'box', int(fd.get('sort') || 0, 0, 999, 'Order'), fd.get('active') === 'on']
    if (id) await q('update categories set name=$2,blurb=$3,icon=$4,sort=$5,active=$6 where id=$1', [int(id), ...v])
    else if (!(await one('insert into categories (slug,name,blurb,icon,sort,active) values ($1,$2,$3,$4,$5,$6) on conflict (slug) do nothing returning id', [slugify(name), ...v]))) throw new Oops('That category already exists.')
    forget('categories')
    await audit(a.id, id ? 'Edited category' : 'Added category', name)
    return { ok: 'Category saved' }
  })
}
export async function saveCoupon(fd: FormData) {
  return run(async () => { const a = await needAdmin(); await createCoupon(fd, null); await audit(a.id, 'Created coupon', str(fd, 'code').toUpperCase()); return { ok: 'Coupon created' } })
}
export async function toggleCoupon(id: number) {
  return run(async () => { const a = await needAdmin(), c = await one('update coupons set active=not active where id=$1 returning code,active', [int(id)]); await audit(a.id, c!.active ? 'Turned coupon on' : 'Turned coupon off', c!.code); return { ok: 'Coupon updated' } })
}
export async function toggleReview(id: number) {
  return run(async () => {
    const a = await needAdmin(), r = await one('update reviews set hidden=not hidden where id=$1 returning product_id,hidden', [int(id)])
    if (!r) throw new Oops('Review not found.')
    await q('update products p set rating_avg=coalesce(r.a,0), rating_count=r.n from (select avg(rating)::real a, count(*)::int n from reviews where product_id=$1 and not hidden) r where p.id=$1', [r.product_id])
    await audit(a.id, r.hidden ? 'Hid review' : 'Restored review', `#${id}`)
    return { ok: r.hidden ? 'Review hidden' : 'Review restored' }
  })
}
export async function saveSettings(fd: FormData) {
  return run(async () => {
    const a = await needAdmin(), pct = (k: string, l: string) => { const n = Number(str(fd, k, { min: 1, label: l })); if (!(n >= 0 && n <= 100)) throw new Oops(`${l} must be 0 to 100.`); return Math.round(n * 100) }
    const v: Record<string, string | number> = {
      seller_fee: rupees(fd.get('seller_fee'), 'Registration fee'), commission_bps: pct('commission', 'Commission'), advance_bps: pct('advance', 'Advance'), gst_bps: pct('gst', 'GST'), refund_days: int(fd.get('refund_days'), 0, 90, 'Refund window'),
      min_payout: rupees(fd.get('min_payout'), 'Smallest payout', 1), announcement: str(fd, 'announcement', { max: 160, label: 'Announcement' }), support_email: str(fd, 'support_email', { min: 5, label: 'Support email', re: EMAIL }),
      auto_approve: fd.get('auto_approve') === 'on' ? '1' : '0', sales_paused: fd.get('sales_paused') === 'on' ? '1' : '0',
    }
    await q('insert into settings (key,value) select * from unnest($1::text[],$2::text[]) on conflict (key) do update set value=excluded.value', [Object.keys(v), Object.values(v).map(String)])
    forget('settings')
    await audit(a.id, 'Changed settings')
    return { ok: 'Settings saved' }
  })
}
