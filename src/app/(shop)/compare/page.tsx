import Link from 'next/link'
import { Check } from 'lucide-react'
import { Chip } from '@/components/Chip'
import { AddBtn } from '@/components/client'
import { Empty, Price, Rating } from '@/components/ui'
import { cardsByIds } from '@/lib/catalog'
import { q } from '@/lib/db'
import { num, term } from '@/lib/format'
export const metadata = { title: 'Compare' }
export default async function Page({ searchParams }: { searchParams: Promise<{ ids?: string }> }) {
  const ids = String((await searchParams).ids ?? '').split(',').map(Number).filter((n) => Number.isInteger(n) && n > 0 && n < 2 ** 31).slice(0, 4), ps = await cardsByIds(ids)
  if (ps.length < 2) return <div className="wrap pt-10"><Empty title="Pick at least two products to compare"><Link href="/search" className="btn-brand mt-4">Browse software</Link></Empty></div>
  const feats = await q('select id,features,version from products where id=any($1::int[])', [ids])
  const rows: [string, (p: (typeof ps)[0]) => React.ReactNode][] = [['Price', (p) => <Price price={p.price} mrp={p.mrp} />], ['Rating', (p) => <Rating v={p.rating_avg} n={p.rating_count} />], ['Sold', (p) => num(p.sold)], ['Maker', (p) => p.store_name], ['Runs on', (p) => p.platforms.join(', ')], ['Licence', (p) => term(p.term_days)], ['Version', (p) => feats.find((f) => f.id === p.id)?.version],
    ['Features', (p) => <ul className="space-y-1.5">{feats.find((f) => f.id === p.id)?.features.map((f: string) => <li key={f} className="flex gap-2"><Check size={16} className="mt-1 shrink-0 text-ok" />{f}</li>)}</ul>]]
  return <div className="wrap pt-8"><h1 className="mb-6 text-3xl">Compare</h1><div className="card overflow-x-auto"><table className="w-full min-w-[720px] text-left"><thead><tr className="stage"><td className="w-32" />{ps.map((p) => <th key={p.id} className="px-5 pt-8 pb-5 align-bottom"><Link href={`/p/${p.slug}`} className="pull block"><Chip name={p.name} palette={p.palette} pattern={p.pattern} w={92} className="mb-6 ml-3" /><span className="text-xl font-bold">{p.name}</span></Link></th>)}</tr></thead><tbody>{rows.map(([k, f]) => <tr key={k} className="border-t border-line align-top"><th className="px-5 py-4 font-medium text-mute">{k}</th>{ps.map((p) => <td key={p.id} className="px-5 py-4">{f(p)}</td>)}</tr>)}<tr className="border-t border-line"><td />{ps.map((p) => <td key={p.id} className="px-5 py-5">{p.custom ? <Link href={`/start/${p.plan_id}`} className="btn-brand">Order</Link> : <AddBtn planId={p.plan_id} className="btn-brand" />}</td>)}</tr></tbody></table></div></div>
}
