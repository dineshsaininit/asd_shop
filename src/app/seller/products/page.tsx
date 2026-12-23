import Link from 'next/link'
import { Empty, Head, Mini, Rating, Status, Table } from '@/components/ui'
import { needSeller } from '@/lib/auth'
import { q } from '@/lib/db'
import { inr, num } from '@/lib/format'
export default async function Page() {
  const u = await needSeller(), rows = await q("select p.*, c.name category, (select min(price) from plans where product_id=p.id and active) price, (select coalesce(sum(n),0) from product_views where product_id=p.id and day>current_date-30) v30, (select count(*) from license_pool where product_id=p.id and license_id is null) keys from products p join categories c on c.id=p.category_id where seller_id=$1 order by p.updated_at desc", [u.sellerId])
  return <><Head title="Products" sub={`${rows.length} in your store`}><Link href="/seller/products/new" className="btn-gold">Add product</Link></Head>{rows.length ? <Table head={['Product', 'Price from', 'Sold', 'Views (30 days)', 'Rating', 'Status']}>{rows.map((p) => <tr key={p.id} className="hover:bg-soft/60"><td><Link href={`/seller/products/${p.id}`} className="flex items-center gap-4"><Mini p={p} /><span><b>{p.name}</b><span className="block text-sm text-mute">{p.category}{p.key_mode === 'pool' && `, ${p.keys} keys left`}</span></span></Link></td><td className="num">{p.price ? inr(p.price) : 'Free'}</td><td className="num">{num(p.sold)}</td><td className="num">{num(p.v30)}</td><td><Rating v={p.rating_avg} n={p.rating_count} /></td><td><Status s={p.status} />{p.status === 'rejected' && <p className="mt-1 max-w-52 text-sm text-bad">{p.status_note}</p>}</td></tr>)}</Table> : <Empty title="Put your first product on the shelf"><Link href="/seller/products/new" className="btn-gold mt-4">Add product</Link></Empty>}</>
}
