import Link from 'next/link'
import { cookies } from 'next/headers'
import { notFound } from 'next/navigation'
import { startOrder, useCode as applyCode } from '@/actions/project'
import { dropCoupon } from '@/actions/shop'
import { Attach } from '@/components/ChatBox'
import { Chip } from '@/components/Chip'
import { ActBtn, Form, Submit } from '@/components/client'
import { PayForm } from '@/components/Pay'
import { Field } from '@/components/ui'
import { needUser } from '@/lib/auth'
import { findCoupon, planLine, quote, split } from '@/lib/commerce'
import type { Row } from '@/lib/db'
import { inr, term } from '@/lib/format'
import { settings } from '@/lib/settings'
import { STATES } from '@/lib/states'
export const metadata = { title: 'Start your order' }
export default async function Page({ params }: { params: Promise<{ plan: string }> }) {
  const id = Number((await params).plan)
  if (!Number.isInteger(id) || id < 1 || id > 2 ** 31 - 1) notFound()
  const u = await needUser(`/start/${id}`), [lines, cfg, jar] = await Promise.all([planLine(id), settings(), cookies()]), l = lines[0]
  if (!l) notFound()
  const own = l.seller_user === u.id, code = jar.get('as_coupon')?.value
  let c: Row | null = null
  if (code) try { c = await findCoupon(code, lines, u.id) } catch {}
  const t = quote(lines, c, cfg.gstBps, 0), pay = split(t.total, cfg.advanceBps), today = new Date(Date.now() + 19800_000).toISOString().slice(0, 10)
  return <div className="wrap max-w-6xl! pt-8"><h1 className="text-4xl">Tell {l.store_name} what you need</h1><p className="mt-2 mb-7 text-lg text-mute">Pay {inr(pay.advance)} now. You pay the other {inr(pay.balance)} only after it is delivered.</p>
    {own || !l.available ? <p className="card p-6 text-lg">{own ? "This is your own product, so you can't order it." : 'This product is not available right now.'} <Link href={`/p/${l.slug}`} className="link">Back to the product</Link></p> :
    <div className="grid items-start gap-7 lg:grid-cols-[1fr_360px]">
      <div className="card p-6 sm:p-8"><PayForm start={startOrder.bind(null, id)} what={`Advance for ${l.name}`} label={pay.advance ? `Pay ${inr(pay.advance)} advance` : 'Send my order'} className="grid gap-5 sm:grid-cols-2 [&_.min-h-13]:sm:col-span-2">
        <Field label="Describe what you need" hint="What it should do, who will use it, and anything that must be included" className="sm:col-span-2"><textarea name="brief" className="field" style={{ minHeight: 210 }} required minLength={20} maxLength={6000} placeholder="Example: Billing for my medical shop with two counters. GST bills, stock with expiry alerts, and a daily sales report on WhatsApp." /></Field>
        <div className="sm:col-span-2"><span className="label">Files that help (optional)</span><Attach name="files" /><p className="hint">Screenshots, sample bills, documents. Up to 5 files, 10 MB each.</p></div>
        <Field label="Needed by (optional)"><input name="need_by" type="date" min={today} className="field" /></Field><Field label="Mobile number"><input name="phone" type="tel" className="field" autoComplete="tel" required defaultValue={u.phone ?? ''} /></Field>
        <Field label="Full name"><input name="name" className="field" autoComplete="name" required defaultValue={u.name} /></Field><Field label="State"><select name="state" className="field" required defaultValue={u.state ?? ''}><option value="" disabled>Choose a state</option>{STATES.map((s) => <option key={s}>{s}</option>)}</select></Field>
        <Field label="Company (optional)"><input name="company" className="field" autoComplete="organization" defaultValue={u.company ?? ''} /></Field><Field label="GSTIN (optional)"><input name="gstin" className="field uppercase" maxLength={15} defaultValue={u.gstin ?? ''} /></Field>
        <p className="text-sm text-mute sm:col-span-2">You can cancel for a full refund of the advance until the maker accepts. By paying you accept the <Link href="/help/terms" className="link">terms</Link> and <Link href="/help/refunds" className="link">refund policy</Link>.</p>
      </PayForm></div>
      <aside className="card overflow-hidden lg:sticky lg:top-36"><div className="stage pull grid place-items-center py-8"><Chip name={l.name} maker={l.store_name} palette={l.palette} pattern={l.pattern} w={130} /></div><div className="p-5"><p className="text-lg font-semibold">{l.name}</p><p className="text-mute">{l.plan_name}, {term(l.term_days)}</p>
        <dl className="num mt-4 space-y-2 border-t border-line pt-4"><div className="flex justify-between"><dt>Price, GST included</dt><dd>{inr(t.subtotal)}</dd></div>{t.discount > 0 && <div className="flex justify-between text-ok"><dt>Coupon {c?.code}</dt><dd>−{inr(t.discount)}</dd></div>}<div className="flex items-baseline justify-between text-lg font-bold"><dt>Pay now</dt><dd className="text-2xl">{inr(pay.advance)}</dd></div><div className="flex justify-between text-mute"><dt>After delivery</dt><dd>{inr(pay.balance)}</dd></div></dl>
        <div className="mt-4 border-t border-line pt-4">{c ? <ActBtn action={dropCoupon} className="link text-[15px]">Remove coupon</ActBtn> : <Form action={applyCode.bind(null, id)} className="flex gap-2"><input name="code" className="field uppercase" placeholder="Coupon code" aria-label="Coupon code" required /><Submit className="btn-line">Apply</Submit></Form>}</div></div></aside>
    </div>}</div>
}
