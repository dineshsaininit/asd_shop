import { notFound } from 'next/navigation'
import { Card, Empty, Verified } from '@/components/ui'
import { search } from '@/lib/catalog'
import { one } from '@/lib/db'
import { num } from '@/lib/format'
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params, [s, res] = await Promise.all([one("select s.*, (select coalesce(sum(sold),0) from products where seller_id=s.id) sold, (select avg(rating_avg) from products where seller_id=s.id and rating_count>0) r from sellers s where slug=$1 and status='approved'", [slug]), search({ seller: slug })])
  if (!s) notFound()
  return <><section className="border-b border-line bg-card"><div className="wrap flex flex-wrap items-center gap-5 py-9"><span className="grid size-18 place-items-center rounded-2xl text-3xl font-bold text-white" style={{ background: `hsl(${s.hue} 45% 38%)` }}>{s.store_name[0]}</span><div className="flex-1"><h1 className="text-3xl">{s.store_name} <Verified /></h1><p className="mt-1 text-mute">{s.tagline}</p><p className="num mt-2 text-[15px] text-mute">{num(s.sold)} sold{s.r ? `, rated ${Number(s.r).toFixed(1)}` : ''}, here since {new Date(s.created_at).getFullYear()}</p></div>{s.website && <a href={s.website} target="_blank" rel="noopener nofollow" className="btn-line">Visit website</a>}</div></section>
    <div className="wrap pt-10">{s.about && <p className="mb-8 max-w-[68ch] whitespace-pre-line">{s.about}</p>}{res.rows.length ? <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">{res.rows.map((p) => <Card key={p.id} p={p} />)}</div> : <Empty title="No products yet" />}</div></>
}
