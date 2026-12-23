import Link from 'next/link'
import { notFound } from 'next/navigation'
import { askRefund, payAgain } from '@/actions/shop'
import { Chip } from '@/components/Chip'
import { CloseOnDone, CopyBtn, Pop, Submit } from '@/components/client'
import { PayForm } from '@/components/Pay'
import { Project } from '@/components/Project'
import { Totals } from '@/components/Totals'
import { Status } from '@/components/ui'
import { needUser } from '@/lib/auth'
import { one, q } from '@/lib/db'
import { dayTime, inr, term } from '@/lib/format'
import { settings } from '@/lib/settings'
export const metadata = { title: 'Order' }
export default async function Page({ params, searchParams }: { params: Promise<{ number: string }>; searchParams: Promise<{ new?: string }> }) {
  const u = await needUser('/orders'), { number } = await params, fresh = (await searchParams).new
  const o = await one('select * from orders where number=$1 and (user_id=$2 or $3)', [number, u.id, u.role === 'admin'])
  if (!o) notFound()
  if (await one('select 1 x from projects where order_id=$1', [o.id])) return <Project number={o.number} u={u} side={o.user_id === u.id ? 'buyer' : 'admin'} />
  const [items, cfg] = await Promise.all([q('select i.*, p.slug, p.palette, p.pattern, l.key, l.status lstatus from order_items i join products p on p.id=i.product_id left join licenses l on l.order_item_id=i.id where i.order_id=$1 order by i.id', [o.id]), settings()])
  const canRefund = o.paid_at && Date.now() - +new Date(o.paid_at) < cfg.refundDays * 86400_000
  return (
    <div className="wrap max-w-4xl! pt-8">
      {fresh && o.paid_at && <div className="hero pop mb-6 flex flex-wrap items-center justify-between gap-8 rounded-3xl p-8 sm:p-10"><div><h1 className="text-4xl">It&apos;s yours.</h1><p className="mt-2 max-w-md text-lg text-white/85">Your keys are below and in your library. We&apos;ll tell you when new versions come out.</p><Link href="/library" className="btn-brand mt-5">Open my library</Link></div><div className="flex gap-8 pr-4">{items.slice(0, 2).map((i, n) => <div key={i.id} className="drop" style={{ '--i': n } as React.CSSProperties}><Chip name={i.title} palette={i.palette} pattern={i.pattern} w={104} /></div>)}</div></div>}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4"><div><h2 className="text-2xl">Order {o.number}</h2><p className="text-mute">{dayTime(o.paid_at ?? o.created_at)}</p></div><div className="flex items-center gap-3"><Status s={o.status} />{o.paid_at && <Link href={`/orders/${o.number}/invoice`} className="btn-line">Invoice</Link>}</div></div>
      {!o.paid_at && o.user_id === u.id && <div className="card mb-5 flex flex-wrap items-center justify-between gap-4 border-brand p-5"><p>This order is not paid yet. Nothing was charged.</p><div className="w-full sm:w-64"><PayForm start={payAgain.bind(null, o.number) as never} label={`Pay ${inr(o.total)}`} what={`Order ${o.number}`} /></div></div>}
      <div className="grid items-start gap-6 lg:grid-cols-[1fr_300px]">
        <ul className="card divide-y divide-line">{items.map((i) => <li key={i.id} className="flex gap-7 p-5 pl-7"><Chip name={i.title} palette={i.palette} pattern={i.pattern} w={60} /><div className="min-w-0 flex-1"><div className="flex justify-between gap-3"><Link href={`/p/${i.slug}`} className="text-lg font-semibold hover:underline">{i.title}</Link><b className="num">{inr(i.total)}</b></div><p className="text-[15px] text-mute">{i.plan_name}, {term(i.term_days)}, {i.seats} {i.seats === 1 ? 'device' : 'devices'}</p>
          {i.key && i.lstatus === 'active' && <div className="mt-3 flex flex-wrap items-center gap-2"><code className="rounded-lg bg-soft px-3 py-1.5 break-all">{i.key}</code><CopyBtn text={i.key} /></div>}{i.lstatus === 'awaiting_key' && <p className="mt-2 text-warn">The maker is preparing your key. We&apos;ll notify you.</p>}
          {!['active', 'pending'].includes(i.status) && <div className="mt-3"><Status s={i.status} /></div>}{i.refund_note && i.status === 'active' && <p className="mt-2 text-sm text-mute">Refund declined: {i.refund_note}</p>}
          {canRefund && i.status === 'active' && i.total > 0 && o.user_id === u.id && <div className="mt-3"><Pop label="Ask for a refund" title={`Refund ${i.title}`} className="link text-[15px]"><p className="mb-4 text-mute">You&apos;ll get {inr(i.total)} back to the way you paid. The licence stops working once the refund is approved.</p><CloseOnDone action={askRefund.bind(null, i.id)}><textarea name="reason" className="field" required minLength={10} placeholder="What went wrong?" aria-label="Reason" /><Submit className="btn-brand mt-4 w-full">Send request</Submit></CloseOnDone></Pop></div>}</div></li>)}</ul>
        <aside className="card p-5"><Totals t={o as never} /></aside>
      </div></div>
  )
}
