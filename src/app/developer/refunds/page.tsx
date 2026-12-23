import Link from 'next/link'
import { refundApprove, refundReject } from '@/actions/admin'
import { ActBtn } from '@/components/client'
import { Note } from '@/components/Note'
import { Empty, Head, Status, Table } from '@/components/ui'
import { needAdmin } from '@/lib/auth'
import { q } from '@/lib/db'
import { ago, inr } from '@/lib/format'
export default async function Page() {
  await needAdmin()
  const rows = await q("select i.*,o.number,o.paid_at,u.name,u.email,s.store_name,(select count(*) from activations a join licenses l on l.id=a.license_id where l.order_item_id=i.id) used from order_items i join orders o on o.id=i.order_id join users u on u.id=o.user_id join sellers s on s.id=i.seller_id where i.status in ('refund_requested','refunding','refunded') order by (i.status='refunded'), i.id desc limit 200")
  return <><Head title="Refunds" sub="Approving sends the money back through Razorpay and switches off the licence." />{rows.length ? <Table head={['Order', 'Item', 'Reason', 'Amount', 'Status', '']}>{rows.map((r) => <tr key={r.id}><td><Link className="link" href={`/orders/${r.number}`}>{r.number}</Link><br /><span className="text-sm text-mute">{r.name}, bought {ago(r.paid_at)}</span></td><td><b>{r.title}</b><br /><span className="text-sm text-mute">{r.store_name}, used on {r.used} {r.used === 1 ? 'device' : 'devices'}</span></td><td className="max-w-80">{r.refund_reason}{r.refund_note && <p className="text-sm text-bad">{r.refund_note}</p>}</td><td className="num font-semibold">{inr(r.total)}</td><td><Status s={r.status} /></td><td>{r.status !== 'refunded' && <div className="flex justify-end gap-2"><ActBtn action={refundApprove.bind(null, r.id)} confirm={`Refund ${inr(r.total)} to ${r.name}?`} className="btn-brand btn-sm">{r.status === 'refunding' ? 'Try again' : 'Refund'}</ActBtn>{r.status === 'refund_requested' && <Note label="Decline" title="Decline this refund?" hint="Why? The buyer sees this" action={refundReject.bind(null, r.id)} />}</div>}</td></tr>)}</Table> : <Empty title="No refund requests" />}</>
}
