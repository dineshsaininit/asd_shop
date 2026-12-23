import Link from 'next/link'
import type { Metadata } from 'next'
import { Card, Empty } from '@/components/ui'
import { getUser } from '@/lib/auth'
import { PAGE, search } from '@/lib/catalog'
import { q } from '@/lib/db'
import { num } from '@/lib/format'
import { categories } from '@/lib/settings'

type SP = Record<string, string | undefined>
export const metadata: Metadata = { title: 'Browse software' }
const SORTS = [['popular', 'Most popular'], ['rating', 'Top rated'], ['new', 'Newest'], ['price', 'Price: low to high'], ['-price', 'Price: high to low'], ['discount', 'Biggest discount']]
export default async function Page({ searchParams }: { searchParams: Promise<SP> }) {
  const raw = await searchParams, sp: SP = Object.fromEntries(Object.entries(raw).filter(([, v]) => typeof v === 'string' && v))
  const n = (v?: string) => { const x = Number(v); return v && Number.isInteger(x) && x >= 0 && x < 1e7 ? x : undefined }, page = Math.max(1, Math.min(200, n(sp.page) ?? 1))
  const [u, cats, res] = await Promise.all([getUser(), categories(), search({ q: sp.q?.slice(0, 80), category: sp.category, platform: sp.platform, delivery: sp.delivery, min: n(sp.min), max: n(sp.max), rating: n(sp.rating), term: sp.term, deals: sp.deals === '1', sort: sp.sort, page })])
  const wished = new Set(u ? (await q('select product_id from wishlist where user_id=$1', [u.id])).map((r) => r.product_id) : [])
  const to = (o: SP) => { const m = Object.entries({ ...sp, page: undefined, ...o }).filter(([, v]) => v) as unknown as [string, string][]; return `/search?${new URLSearchParams(m)}` }
  const cat = cats.find((c) => c.slug === sp.category)
  const Opt = ({ k, v, children }: { k: string; v: string; children: React.ReactNode }) => { const on = sp[k] === v; return <Link href={to({ [k]: on ? undefined : v })} aria-current={on || undefined} className={`flex min-h-9 items-center gap-2.5 rounded-lg px-2 text-[15px] hover:bg-soft ${on ? 'font-semibold text-link' : ''}`}><span className={`size-4 shrink-0 rounded border ${on ? 'border-link bg-link' : 'border-mute/50'}`} />{children}</Link> }
  const Group = ({ t, children }: { t: string; children: React.ReactNode }) => <div className="border-t border-line py-4 first:border-0 first:pt-0"><h2 className="mb-1.5 px-2 text-base font-semibold" style={{ fontStretch: '100%' }}>{t}</h2>{children}</div>
  const filters = <>
    <Group t="Category">{cats.map((c) => <Opt key={c.id} k="category" v={c.slug}>{c.name}</Opt>)}</Group>
    <Group t="Price (₹)"><form action="/search" className="flex items-center gap-2 px-2 pt-1">{Object.entries(sp).filter(([k]) => !['min', 'max', 'page'].includes(k)).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}<input name="min" inputMode="numeric" defaultValue={sp.min} placeholder="Min" aria-label="Lowest price" className="field min-h-10! px-2 py-1" /><input name="max" inputMode="numeric" defaultValue={sp.max} placeholder="Max" aria-label="Highest price" className="field min-h-10! px-2 py-1" /><button className="btn-line btn-sm">Go</button></form><div className="mt-2"><Opt k="max" v="0">Free</Opt></div></Group>
    <Group t="Runs on">{['Windows', 'macOS', 'Linux', 'Web', 'Android', 'iOS'].map((p) => <Opt key={p} k="platform" v={p}>{p}</Opt>)}</Group>
    <Group t="Rating"><Opt k="rating" v="4">4 stars and up</Opt><Opt k="rating" v="3">3 stars and up</Opt></Group>
    <Group t="Delivery"><Opt k="delivery" v="download">Download</Opt><Opt k="delivery" v="saas">Online account</Opt><Opt k="delivery" v="license">Licence key</Opt></Group>
    <Group t="More"><Opt k="term" v="lifetime">Lifetime licence</Opt><Opt k="deals" v="1">On deal now</Opt></Group>
  </>
  const pages = Math.ceil(res.total / PAGE)
  return (
    <div className="wrap grid gap-8 pt-6 sm:pt-8 grid-cols-[minmax(0,1fr)] lg:grid-cols-[250px_minmax(0,1fr)]">
      <aside className="card h-fit p-4 max-lg:hidden">{filters}</aside>
      <div>
        <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
          <div><h1 className="text-3xl">{sp.q ? <>Results for “{sp.q}”</> : cat?.name ?? (sp.deals ? 'Deals running now' : 'All software')}</h1><p className="mt-1 text-mute">{num(res.total)} {res.total === 1 ? 'product' : 'products'}{cat && !sp.q ? `. ${cat.blurb}` : ''}</p></div>
          <div className="flex max-w-full gap-1 overflow-x-auto max-lg:-mx-4 max-lg:max-w-[100vw] max-lg:px-4 [scrollbar-width:none]">{SORTS.map(([k, l]) => { const on = (sp.sort ?? (sp.q ? '' : 'popular')) === k; return <Link key={k} href={to({ sort: k })} aria-current={on || undefined} className={`rounded-lg px-3 py-2 text-[15px] font-semibold whitespace-nowrap ${on ? 'bg-deep text-white dark:bg-deep2' : 'text-mute hover:bg-soft max-lg:bg-card max-lg:border max-lg:border-line'}`}>{l}</Link> })}</div>
        </div>
        <details className="card mb-5 p-4 lg:hidden"><summary className="font-semibold">Filters</summary><div className="mt-4">{filters}</div></details>
        {res.rows.length ? <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-3">{res.rows.map((p) => <Card key={p.id} p={p} wished={wished.has(p.id)} />)}</div>
          : <Empty title="No software matches that"><p>Try fewer filters or a shorter search.</p><Link href="/search" className="btn-brand mt-5">Show everything</Link></Empty>}
        {pages > 1 && <nav aria-label="Pages" className="mt-8 flex justify-center gap-2">{Array.from({ length: pages }, (_, i) => i + 1).filter((i) => Math.abs(i - page) < 4).map((i) => <Link key={i} href={to({ page: String(i) })} className={i === page ? 'btn-deep' : 'btn-line'}>{i}</Link>)}</nav>}
      </div>
    </div>
  )
}
