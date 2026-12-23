import Link from 'next/link'
import { cookies } from 'next/headers'
import { applyCoupon, dropCoupon, setQty } from '@/actions/shop'
import { Chip } from '@/components/Chip'
import { ActBtn, Form, Qty, Submit } from '@/components/client'
import { Empty } from '@/components/ui'
import { Totals } from '@/components/Totals'
import { cartOwner, getUser } from '@/lib/auth'
import { cartLines, findCoupon, quote } from '@/lib/commerce'
import type { Row } from '@/lib/db'
import { inr, term } from '@/lib/format'
import { settings } from '@/lib/settings'

export const metadata = { title: 'Cart' }
export default async function Cart() {
  const [u, cfg, lines, jar] = await Promise.all([getUser(), settings(), cartOwner().then(cartLines), cookies()])
  if (!lines.length) return <div className="wrap pt-10"><Empty title="Your cart is empty"><p>Find a tool that does the job.</p><Link href="/search" className="btn-brand mt-5">Browse software</Link></Empty></div>
  let coupon: Row | null = null, err = ''
  const code = jar.get('as_coupon')?.value
  if (code) try { coupon = await findCoupon(code, lines, u?.id ?? null) } catch (e) { err = (e as Error).message }
  const t = quote(lines, coupon, cfg.gstBps, 0), bad = lines.some((l) => !l.available)
  return (
    <div className="wrap pt-8"><h1 className="mb-6 text-3xl">Your cart</h1>
      <div className="grid items-start gap-8 lg:grid-cols-[1fr_380px]">
        <ul className="card divide-y divide-line">{lines.map((l) => (
          <li key={l.plan_id} className="flex flex-wrap items-center gap-x-7 gap-y-4 p-5 pl-7"><Chip name={l.name} palette={l.palette} pattern={l.pattern} w={64} />
            <div className="min-w-44 flex-1"><Link href={`/p/${l.slug}`} className="text-lg font-semibold hover:underline">{l.name}</Link><p className="text-[15px] text-mute">{l.plan_name}, {term(l.term_days)}, by {l.store_name}</p>{!l.available && <p className="font-semibold text-bad">No longer available</p>}</div>
            <Qty planId={l.plan_id} qty={l.qty} /><div className="num w-24 text-right"><b className="text-lg">{inr(l.price * l.qty)}</b>{l.mrp > l.price && <s className="block text-sm text-mute">{inr(l.mrp * l.qty)}</s>}</div>
            <ActBtn action={setQty.bind(null, l.plan_id, 0)} className="text-sm font-semibold text-mute hover:text-bad">Remove</ActBtn></li>))}</ul>
        <aside className="card sticky top-36 p-5">
          {coupon ? <div className="mb-4 flex items-center justify-between rounded-xl bg-oksoft px-4 py-3 text-ok"><b>{coupon.code} applied</b><ActBtn action={dropCoupon} className="font-semibold underline">Remove</ActBtn></div>
            : <Form action={applyCoupon} className="mb-4 flex gap-2"><input name="code" className="field uppercase" placeholder="Coupon code" aria-label="Coupon code" defaultValue={code} /><Submit className="btn-line">Apply</Submit></Form>}
          {err && <p className="mb-3 text-sm text-bad">{err}</p>}
          <Totals t={t} />
          {bad ? <p className="mt-4 text-bad">Remove unavailable items to continue.</p> : <Link href="/checkout" className="btn-brand mt-5 min-h-13 w-full text-lg">{t.total ? 'Go to checkout' : 'Get it free'}</Link>}
        </aside>
      </div></div>
  )
}
