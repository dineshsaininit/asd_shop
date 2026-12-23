import { notFound } from 'next/navigation'
import { Card, Empty, Verified } from '@/components/ui'
import { search } from '@/lib/catalog'
import { one } from '@/lib/db'
import { num } from '@/lib/format'
export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params, [s, res] = await Promise.all([one("select s.*, (select coalesce(sum(sold),0) from products where seller_id=s.id) sold, (select avg(rating_avg) from products where seller_id=s.id and rating_count>0) r from sellers s where slug=$1 and status='approved'", [slug]), search({ seller: slug })])
  if (!s) notFound()
  return <><section style={{ background: `hsl(${s.hue} 62% 22%)` }} className="text-white"><div className="wrap flex flex-wrap items-center gap-6 py-12"><span className="grid size-24 place-items-center rounded-2xl bg-white text-5xl font-extrabold" style={{ color: `hsl(${s.hue} 62% 26%)` }}>{s.store_name[0]}</span><div className="flex-1"><h1 className="text-4xl">{s.store_name} <span className="inline-block rounded-full bg-white p-1 align-middle"><Verified /></span></h1><p className="mt-1 text-lg text-white/85">{s.tagline}</p><p className="num mt-2 text-white/75">{num(s.sold)} sold{s.r ? `, rated ${Number(s.r).toFixed(1)}` : ''}, here since {new Date(s.created_at).getFullYear()}</p></div>{s.website && <a href={s.website} target="_blank" rel="noopener nofollow" className="btn bg-white/15 hover:bg-white/25">Visit website</a>}</div></section>
    <div className="wrap pt-10">{s.about && <p className="mb-8 max-w-[68ch] whitespace-pre-line">{s.about}</p>}{res.rows.length ? <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">{res.rows.map((p) => <Card key={p.id} p={p} />)}</div> : <Empty title="No products yet" />}</div></>
}
