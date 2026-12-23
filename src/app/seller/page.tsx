import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { Columns } from '@/components/Chart'
import { Empty, Head, Mini, Stat, Status, Table } from '@/components/ui'
import { needSeller } from '@/lib/auth'
import { balance } from '@/lib/commerce'
import { one, q } from '@/lib/db'
import { ago, inr, inrShort, num } from '@/lib/format'
import { daily } from '@/lib/series'
export default async function Page({ searchParams }: { searchParams: Promise<{ welcome?: string }> }) {
  const u = await needSeller(), s = u.sellerId, welcome = (await searchParams).welcome
  const [bal, chart, m, top, recent, todo] = await Promise.all([balance(s), daily('sum(i.earning)', 'order_items i join orders o on o.id=i.order_id', 'o.paid_at', "i.seller_id=$1 and i.status<>'refunded'", [s]),
    one(`select (select count(*) from order_items i join orders o on o.id=i.order_id where i.seller_id=$1 and o.paid_at>((((now() at time zone 'Asia/Kolkata')::date-29)::timestamp) at time zone 'Asia/Kolkata')) orders, (select coalesce(sum(n),0) from product_views v join products p on p.id=v.product_id where p.seller_id=$1 and v.day>current_date-30) views, (select avg(r.rating) from reviews r join products p on p.id=r.product_id where p.seller_id=$1 and not r.hidden) rating`, [s]),
    q('select id,name,palette,pattern,sold,rating_avg from products where seller_id=$1 order by sold desc limit 5', [s]),
    q('select i.id,i.title,i.plan_name,i.earning,i.status,o.paid_at,o.number,u.name from order_items i join orders o on o.id=i.order_id join users u on u.id=o.user_id where i.seller_id=$1 and o.paid_at is not null order by o.paid_at desc limit 6', [s]),
    one("select (select count(*) from products where seller_id=$1) products, (select count(*) from products where seller_id=$1 and status='rejected') fix, (select 1 from payout_accounts where seller_id=$1) account, (select string_agg(name,', ') from products p where p.seller_id=$1 and p.key_mode='pool' and p.status='live' and (select count(*) from license_pool k where k.product_id=p.id and k.license_id is null)<5) low", [s])])
  const tasks = ([[!todo!.products, 'Add your first product', '/seller/products/new'], [!todo!.account, 'Add a bank account or UPI ID to get paid', '/seller/payouts'], [todo!.fix > 0, `${todo!.fix} product needs changes before it can go live`, '/seller/products'], [todo!.low, `Licence keys running low: ${todo!.low}`, '/seller/products']] as [unknown, string, string][]).filter(([x]) => x)
  return <>
    {welcome && <div className="hero pop mb-6 rounded-2xl p-7"><h2 className="text-3xl">You are plugged in, {u.storeName}.</h2><p className="mt-1 text-white/85">Your registration is paid. Add your first product while we review your store.</p></div>}
    <Head title={u.storeName} sub="Your last 30 days"><Link href="/seller/products/new" className="btn-brand">Add product</Link></Head>
    {tasks.length > 0 && <div className="card mb-6 divide-y divide-line overflow-hidden">{tasks.map(([, t, h]) => <Link key={t} href={h} className="flex items-center justify-between px-5 py-3.5 font-medium hover:bg-soft"><span className="flex items-center gap-3"><span className="size-2.5 rounded-full bg-brand" />{t}</span><ArrowRight size={18} /></Link>)}</div>}
    <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4"><Stat label="Ready to withdraw" value={inrShort(bal.available)} note={`${inr(bal.pending)} unlocking soon`} href="/seller/payouts" /><Stat label="Orders" value={num(m!.orders)} href="/seller/orders" /><Stat label="Product views" value={num(m!.views)} note={m!.views ? `${((m!.orders / m!.views) * 100).toFixed(1)}% turned into orders` : undefined} /><Stat label="Average rating" value={m!.rating ? Number(m!.rating).toFixed(1) : 'None yet'} href="/seller/feedback" /></div>
    <div className="mt-6 grid items-start gap-6 xl:grid-cols-[1.7fr_1fr]"><Columns data={chart} title="Your earnings" money small /><section className="card p-5"><h2 className="mb-4 text-lg">Best sellers</h2>{top.length ? <ul className="space-y-4">{top.map((p) => <li key={p.id}><Link href={`/seller/products/${p.id}`} className="flex items-center gap-4"><Mini p={p} /><span className="min-w-0 flex-1 truncate font-semibold">{p.name}</span><span className="num text-mute">{num(p.sold)} sold</span></Link></li>)}</ul> : <p className="text-mute">Your products show up here once they sell.</p>}</section></div>
    <h2 className="mt-8 mb-3 text-xl">Latest orders</h2>{recent.length ? <Table head={['Product', 'Buyer', 'You earn', 'When', 'Status']}>{recent.map((r) => <tr key={r.id}><td><b>{r.title}</b><br /><span className="text-sm text-mute">{r.plan_name}, {r.number}</span></td><td>{r.name}</td><td className="num font-semibold">{inr(r.earning)}</td><td className="whitespace-nowrap">{ago(r.paid_at)}</td><td><Status s={r.status} /></td></tr>)}</Table> : <Empty title="No orders yet">Share your store link to get the first one.</Empty>}</>
}
