import Link from 'next/link'
import { Find } from '@/components/Note'
import { Empty, Head, Status, Table, Tabs } from '@/components/ui'
import { needAdmin } from '@/lib/auth'
import { q } from '@/lib/db'
import { dayTime, inr } from '@/lib/format'
export default async function Page({ searchParams }: { searchParams: Promise<{ status?: string; q?: string }> }) {
  await needAdmin()
  const sp = await searchParams, st = sp.status ?? 'all', rows = await q("select o.*,u.name,u.email,p.rzp_payment_id,p.error,(select string_agg(title,', ') from order_items where order_id=o.id) items from orders o join users u on u.id=o.user_id left join payments p on p.purpose='order' and p.ref_id=o.id where ($1='all' or o.status=$1) and ($2='' or o.number||' '||u.email||' '||u.name||' '||coalesce(p.rzp_payment_id,'') ilike '%'||$2||'%') order by o.id desc limit 200", [st, sp.q ?? ''])
  return <><Head title="Orders"><Find q={sp.q} keep={{ status: st }} hint="Order, buyer or payment ID" /><a href="/api/export?all=1" className="btn-line">Download CSV</a></Head><Tabs at={st} href={(k) => `/developer/orders?status=${k}`} items={[['all', 'All'], ['paid', 'Paid'], ['created', 'Payment due'], ['failed', 'Failed'], ['refunded', 'Refunded']]} />{rows.length ? <Table head={['Order', 'Buyer', 'Items', 'Total', 'Payment', 'Status']}>{rows.map((o) => <tr key={o.id}><td className="whitespace-nowrap"><Link href={`/orders/${o.number}`} className="link">{o.number}</Link><br /><span className="text-sm text-mute">{dayTime(o.created_at)}</span></td><td>{o.name}<br /><span className="text-sm text-mute">{o.email}</span></td><td className="max-w-72">{o.items}</td><td className="num font-semibold">{inr(o.total)}{o.coupon_code && <span className="block text-sm font-normal text-mute">{o.coupon_code}</span>}</td><td className="text-sm">{o.rzp_payment_id ?? o.payment_mode ?? ''}{o.error && <span className="block text-bad">{o.error}</span>}</td><td><Status s={o.status} /></td></tr>)}</Table> : <Empty title="No orders here" />}</>
}
