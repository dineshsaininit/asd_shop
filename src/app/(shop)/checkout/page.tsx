import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { checkout } from '@/actions/shop'
import { Chip } from '@/components/Chip'
import { PayForm } from '@/components/Pay'
import { Totals } from '@/components/Totals'
import { Field } from '@/components/ui'
import { needUser } from '@/lib/auth'
import { cartLines, findCoupon, quote } from '@/lib/commerce'
import type { Row } from '@/lib/db'
import { inr } from '@/lib/format'
import { settings } from '@/lib/settings'
import { STATES } from '@/lib/states'

export const metadata = { title: 'Checkout' }
export default async function Page() {
  const u = await needUser('/checkout'), [lines, cfg, jar] = await Promise.all([cartLines(`u:${u.id}`), settings(), cookies()])
  if (!lines.length) redirect('/cart')
  let c: Row | null = null
  const code = jar.get('as_coupon')?.value
  if (code) try { c = await findCoupon(code, lines, u.id) } catch { redirect('/cart') }
  const t = quote(lines, c, cfg.gstBps, 0)
  return (
    <div className="wrap max-w-5xl! pt-8"><h1 className="mb-6 text-3xl">Checkout</h1>
      <div className="grid items-start gap-8 lg:grid-cols-[1fr_360px]">
        <div className="card p-6"><h2 className="mb-1 text-xl">Billing details</h2><p className="mb-5 text-mute">These go on your invoice. Keys are sent to {u.email}.</p>
          <PayForm start={checkout} what={lines.length === 1 ? lines[0].name : `${lines.length} products`} label={t.total ? `Pay ${inr(t.total)}` : 'Get it free'} className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name"><input name="name" className="field" autoComplete="name" required defaultValue={u.name} /></Field>
            <Field label="Mobile number"><input name="phone" type="tel" className="field" autoComplete="tel" required defaultValue={u.phone ?? ''} /></Field>
            <Field label="State"><select name="state" className="field" required defaultValue={u.state ?? ''}><option value="" disabled>Choose a state</option>{STATES.map((s) => <option key={s}>{s}</option>)}</select></Field>
            <Field label="Company (optional)"><input name="company" className="field" autoComplete="organization" defaultValue={u.company ?? ''} /></Field>
            <Field label="GSTIN (optional)" hint="Add it to claim input tax credit" className="sm:col-span-2"><input name="gstin" className="field uppercase" maxLength={15} defaultValue={u.gstin ?? ''} /></Field>
            <div className="mt-2 sm:col-span-2" />
            <p className="text-sm text-mute sm:col-span-2 sm:row-start-6">By paying you accept the <a href="/help/terms" className="link">terms</a> and <a href="/help/refunds" className="link">refund policy</a>.</p>
          </PayForm></div>
        <aside className="card p-5"><ul className="mb-5 space-y-4">{lines.map((l) => <li key={l.plan_id} className="flex items-center gap-5 pl-2"><Chip name={l.name} palette={l.palette} pattern={l.pattern} w={38} /><div className="min-w-0 flex-1"><p className="truncate font-semibold">{l.name}</p><p className="text-sm text-mute">{l.plan_name}{l.qty > 1 && ` × ${l.qty}`}</p></div><span className="num">{inr(l.price * l.qty)}</span></li>)}</ul><Totals t={t} /></aside>
      </div></div>
  )
}
