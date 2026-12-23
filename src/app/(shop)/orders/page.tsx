import Link from 'next/link'
import { Chip } from '@/components/Chip'
import { Empty, Status } from '@/components/ui'
import { needUser } from '@/lib/auth'
import { q } from '@/lib/db'
import { day, inr } from '@/lib/format'
export const metadata = { title: 'Orders' }
export default async function Page() {
  const u = await needUser('/orders')
  const rows = await q("select o.*, pr.stage, json_agg(json_build_object('t',i.title,'p',p.palette,'n',p.pattern) order by i.id) items from orders o join order_items i on i.order_id=o.id join products p on p.id=i.product_id left join projects pr on pr.order_id=o.id where o.user_id=$1 group by o.id, pr.stage order by o.id desc limit 100", [u.id])
  return <div className="wrap max-w-4xl! pt-8"><h1 className="mb-6 text-3xl">Orders</h1>{rows.length ? <div className="space-y-3">{rows.map((o) => <Link key={o.id} href={`/orders/${o.number}`} className="card flex flex-wrap items-center gap-6 p-5 pl-7 hover:shadow-lift"><div className="flex gap-4">{o.items.slice(0, 3).map((i: { t: string; p: number; n: string }, k: number) => <Chip key={k} name={i.t} palette={i.p} pattern={i.n} w={44} />)}</div><div className="min-w-40 flex-1"><p className="font-semibold">{o.items.map((i: { t: string }) => i.t).join(', ')}</p><p className="text-sm text-mute">{o.number}, {day(o.created_at)}</p></div><b className="num">{inr(o.total)}</b><Status s={o.stage && (o.stage !== 'done' || o.status === 'paid') ? o.stage : o.status} /></Link>)}</div> : <Empty title="No orders yet"><Link href="/search" className="btn-brand mt-4">Browse software</Link></Empty>}</div>
}
