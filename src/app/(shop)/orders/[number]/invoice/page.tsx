import { notFound } from 'next/navigation'
import { PrintBtn } from '@/components/client'
import { Logo, Table } from '@/components/ui'
import { needUser } from '@/lib/auth'
import { one, q } from '@/lib/db'
import { day, inr } from '@/lib/format'
export const metadata = { title: 'Invoice' }
export default async function Page({ params }: { params: Promise<{ number: string }> }) {
  const u = await needUser('/orders'), o = await one('select * from orders where number=$1 and paid_at is not null and (user_id=$2 or $3)', [(await params).number, u.id, u.role === 'admin'])
  if (!o) notFound()
  const [items, pay] = await Promise.all([q('select i.*, s.legal_name, s.store_name, s.gstin from order_items i join sellers s on s.id=i.seller_id where order_id=$1 order by i.id', [o.id]), one("select string_agg(rzp_payment_id, ', ' order by id) rzp_payment_id from payments where purpose in ('order','advance','balance') and ref_id=$1 and status='paid'", [o.id])]), b = o.billing
  return (
    <div className="wrap max-w-4xl! pt-8"><div className="mb-4 flex justify-end"><PrintBtn /></div>
      <div className="card p-6 sm:p-10"><div className="flex flex-wrap justify-between gap-6"><Logo light={false} /><div className="sm:text-right"><h1 className="text-2xl">Invoice</h1><p className="text-mute">{o.number}<br />{day(o.paid_at)}</p></div></div>
        <div className="my-8 grid gap-6 sm:grid-cols-2"><div><p className="text-mute">Billed to</p><p className="font-semibold">{b.company || b.name}</p><p>{b.company && <>{b.name}<br /></>}{b.state}<br />{b.email}<br />{b.phone}{b.gstin && <><br />GSTIN {b.gstin}</>}</p></div><div className="sm:text-right"><p className="text-mute">Payment</p><p>{o.payment_mode === 'demo' ? 'Practice payment (no money charged)' : o.payment_mode === 'free' ? 'Free order' : 'Razorpay'}{pay?.rzp_payment_id && <><br />{pay.rzp_payment_id}</>}</p></div></div>
        <Table head={['Item', 'Sold by', 'Qty', 'Price', 'Discount', 'Amount']}>{items.map((i) => <tr key={i.id}><td><b>{i.title}</b><br /><span className="text-mute">{i.plan_name}</span></td><td>{i.legal_name || i.store_name}{i.gstin && <><br /><span className="text-sm text-mute">GSTIN {i.gstin}</span></>}</td><td className="num">{i.qty}</td><td className="num">{inr(i.unit_price)}</td><td className="num">{inr(i.discount)}</td><td className="num font-semibold">{inr(i.total)}</td></tr>)}</Table>
        <dl className="num mt-6 ml-auto max-w-xs space-y-1.5"><div className="flex justify-between"><dt>Before tax</dt><dd>{inr(o.total - o.tax)}</dd></div><div className="flex justify-between"><dt>GST{o.total > o.tax && ` ${+((o.tax / (o.total - o.tax)) * 100).toFixed(1)}%`}</dt><dd>{inr(o.tax)}</dd></div><div className="flex justify-between border-t border-line pt-2 text-xl font-bold"><dt>Total</dt><dd>{inr(o.total)}</dd></div></dl></div></div>
  )
}
