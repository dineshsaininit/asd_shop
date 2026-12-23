import Link from 'next/link'
import { cookies } from 'next/headers'
import { ArrowRight, MessagesSquare, ReceiptIndianRupee, RotateCcw, ShieldCheck } from 'lucide-react'
import { Studio, Slot } from '@/components/Studio'
import { Chip } from '@/components/Chip'
import { CopyBtn } from '@/components/client'
import { Lineup } from '@/components/Lineup'
import { Card, ICONS, Price, Rating } from '@/components/ui'
import { getUser } from '@/lib/auth'
import { cardsByIds, homeRows } from '@/lib/catalog'
import { q, type Row } from '@/lib/db'
import { inr, num } from '@/lib/format'
import { categories, settings } from '@/lib/settings'

const TINTS = [['#3350e8', '#fff'], ['#101a4d', '#fff'], ['#ff8b5e', '#0a1033'], ['#c8d5ff', '#0d1a55'], ['#6a3fc4', '#fff'], ['#ffd0b8', '#0a1033']]
const Section = ({ title, sub, href, children }: { title: string; sub?: string; href?: string; children: React.ReactNode }) => (
  <section className="wrap mt-12 sm:mt-16"><div className="mb-4 flex sm:mb-6 items-end justify-between gap-4"><div><h2 className="text-[26px] sm:text-3xl">{title}</h2>{sub && <p className="mt-1 text-mute">{sub}</p>}</div>{href && <Link href={href} className="link flex shrink-0 items-center gap-1">See all <ArrowRight size={16} /></Link>}</div>{children}</section>
)
export default async function Home() {
  let ids: number[] = []
  try { ids = (JSON.parse(decodeURIComponent((await cookies()).get('as_seen')?.value ?? '[]')) as unknown[]).filter((x): x is number => Number.isInteger(x)).slice(0, 10) } catch {}
  const [u, cfg, cats, rows, counts, coupons, stores, seen] = await Promise.all([getUser(), settings(), categories(), homeRows(),
    q("select category_id id, count(*) n from products p join sellers s on s.id=p.seller_id where p.status='live' and s.status='approved' group by 1"),
    q('select code,kind,value,min_total,max_discount from coupons where active and public and seller_id is null and (expires_at is null or expires_at>now()) and (usage_limit is null or used<usage_limit) order by id limit 3'),
    q("select s.store_name,s.slug,s.tagline, sum(p.sold) sold, count(*) n, (array_agg(p.name order by p.sold desc))[1:3] names, (array_agg(p.palette order by p.sold desc))[1:3] pals, (array_agg(p.pattern order by p.sold desc))[1:3] pats from sellers s join products p on p.seller_id=s.id and p.status='live' where s.status='approved' group by s.id order by 4 desc limit 4"),
    cardsByIds(ids)])
  const wished = new Set(u ? (await q('select product_id from wishlist where user_id=$1', [u.id])).map((r) => r.product_id) : [])
  const slim = rows.featured.map((p) => ({ slug: p.slug, name: p.name, tagline: p.tagline, store_name: p.store_name, palette: p.palette, pattern: p.pattern, price: p.price, mrp: p.mrp, category: p.category }))
  const rail = (l: Row[]) => <div className="rail">{l.map((p) => <Card key={p.id} p={p} wished={wished.has(p.id)} className="w-[172px] sm:w-[264px]" />)}</div>
  const [first, ...rest] = rows.top
  return (
    <>
      <section className="hero relative isolate overflow-hidden">
        <div className="wrap pt-8 pb-9 sm:pt-12 lg:pt-16">
          <div className="grid items-center gap-8 lg:grid-cols-[1fr_1.08fr] lg:gap-14">
            <div><h1 className="text-[clamp(2.7rem,6.1vw,5.2rem)] leading-[0.94] font-extrabold" style={{ fontStretch: '125%' }}>{['Describe it.', 'Get it built.'].map((x, i) => <span key={x} className="rise block" style={{ '--i': i, color: i ? 'var(--brand)' : undefined } as React.CSSProperties}>{x}</span>)}</h1>
              <p className="rise mt-5 max-w-md text-lg text-white/85" style={{ '--i': 2 } as React.CSSProperties}>Tell an independent maker what your business needs. Pay {cfg.advanceBps / 100}% to start and the rest when it is ready.</p>
              <div className="rise mt-7 flex flex-wrap gap-3" style={{ '--i': 3 } as React.CSSProperties}><Link href="/search" className="btn-brand min-h-13 px-7 text-lg">Browse software</Link><Link href="/sell" className="btn min-h-13 border border-white/30 px-7 text-lg hover:bg-white/10">Sell yours</Link></div></div>
            <Studio />
          </div>
          {slim.length > 0 && <Lineup items={slim} />}
        </div>
      </section>

      <section className="wrap mt-7 sm:mt-8"><div className="flex gap-3 overflow-x-auto max-lg:-mx-4 max-lg:px-4 max-lg:pb-2 [scrollbar-width:none] lg:grid lg:grid-cols-9">
        {cats.map((c, k) => { const I = ICONS[c.icon] ?? ICONS.box; return <Link key={c.id} href={`/search?category=${c.slug}`} className="group flex w-[84px] shrink-0 flex-col items-center gap-2 text-center lg:w-auto"><span className="grid size-[72px] place-items-center rounded-[22px] transition group-hover:-translate-y-1 group-hover:shadow-lift lg:size-20" style={{ background: TINTS[k % TINTS.length][0], color: TINTS[k % TINTS.length][1] }}><I size={30} strokeWidth={1.8} /></span><span className="text-[14px] leading-tight font-semibold sm:text-[15px]">{c.name}</span>{rows.top.length > 0 && <span className="num text-sm text-mute max-lg:hidden">{num(counts.find((x) => x.id === c.id)?.n ?? 0)}</span>}</Link> })}
      </div></section>

      {!rows.top.length && <Section title="The first slots are open" sub="Be one of the makers ASD Shop launches with"><div className="hero grid grid-cols-2 gap-5 rounded-3xl p-5 sm:p-8 lg:grid-cols-4 lg:gap-8">{['Your billing app', 'Your school ERP', 'Your design tool', 'Your next idea'].map((t) => <Link key={t} href="/sell"><Slot label={t} /></Link>)}</div></Section>}
      <Section title="How it works"><ol className="grid gap-4 md:grid-cols-3">{([['Describe it', `Pick a product, write what you need and pay a ${cfg.advanceBps / 100}% advance through Razorpay.`, 'code', 1], ['Watch it get built', 'Chat with the maker, share files and see the delivery date.', 'layers', 0], ['Check, pay, unlock', 'Preview the result. Pay the balance and your files open.', 'signal', 11]] as const).map(([t, b, pat, pal], i) => <li key={t} className="pull card flex items-center gap-6 p-6"><Chip name={`Step ${i + 1}`} palette={pal} pattern={pat} w={92} /><div><h3 className="text-xl font-bold">{t}</h3><p className="mt-1 text-mute">{b}</p></div></li>)}</ol></Section>

      {rows.deals.length > 0 && <Section title="Deals ending soon" sub="Prices go back up when the clock runs out" href="/search?deals=1">{rail(rows.deals)}</Section>}

      {coupons.length > 0 && <section className="mt-12 flex snap-x gap-4 overflow-x-auto px-4 [scrollbar-width:none] md:mx-auto md:mt-14 md:w-full md:max-w-[1320px] md:px-6 md:grid md:grid-cols-3">{coupons.map((c, i) => (
        <div key={c.code} className="ticket flex w-[84vw] shrink-0 snap-center items-center md:w-auto justify-between gap-4 px-8 py-6" style={{ background: ['#ff8b5e', '#c9f23c', '#bcd0ff'][i], color: '#0a1033' }}>
          <div><p className="text-2xl font-extrabold" style={{ fontStretch: '118%' }}>{c.kind === 'percent' ? `${c.value}% off` : `${inr(c.value)} off`}</p><p className="text-[15px]">{c.min_total ? `On orders over ${inr(c.min_total)}` : 'On any order'}{c.max_discount ? `, up to ${inr(c.max_discount)}` : ''}</p></div>
          <div className="text-ink"><CopyBtn text={c.code} label={c.code} /></div>
        </div>))}</section>}

      {first && <Section title="Best sellers" sub="What people are buying most" href="/search?sort=popular">
        <div className="grid gap-4 lg:grid-cols-[1.1fr_1fr_1fr]">
          <Link href={`/p/${first.slug}`} className="pull hero relative flex min-h-96 flex-col items-center justify-between overflow-hidden rounded-2xl p-8 lg:row-span-3"><Chip name={first.name} maker={first.store_name} palette={first.palette} pattern={first.pattern} w={176} className="mt-2" /><div className="mt-10 w-full"><h3 className="text-2xl font-bold">{first.name}</h3><p className="mt-1 text-white/80">{first.tagline}</p><p className="num mt-3 text-white/80"><b className="text-xl text-brand">{first.price ? inr(first.price) : 'Free'}</b> · {num(first.sold)} sold</p></div></Link>
          {rest.slice(0, 6).map((p) => <Link key={p.id} href={`/p/${p.slug}`} className="pull card flex items-center gap-7 p-5 pl-7 transition hover:shadow-lift"><Chip name={p.name} palette={p.palette} pattern={p.pattern} w={66} /><div className="min-w-0"><h3 className="truncate text-lg font-semibold">{p.name}</h3><p className="truncate text-[15px] text-mute">{p.store_name}</p><div className="my-1"><Rating v={p.rating_avg} n={p.rating_count} /></div><Price price={p.price} mrp={p.mrp} /></div></Link>)}
        </div></Section>}

      {rows.fresh.length > 0 && <Section title="Just arrived" href="/search?sort=new">{rail(rows.fresh)}</Section>}

      {stores.length > 0 && <Section title="Stores people trust"><div className="grid gap-4 max-sm:-mx-4 max-sm:flex max-sm:overflow-x-auto max-sm:px-4 max-sm:pb-3 max-sm:[scrollbar-width:none] sm:grid-cols-2 lg:grid-cols-4">{stores.map((s) => (
        <Link key={s.slug} href={`/store/${s.slug}`} className="pull card shrink-0 overflow-hidden transition max-sm:w-[76vw] hover:shadow-lift"><div className="stage flex h-36 items-end justify-center gap-6 pb-5">{s.names.map((n: string, i: number) => <Chip key={n} name={n} palette={s.pals[i]} pattern={s.pats[i]} w={54} />)}</div><div className="p-4"><h3 className="text-lg font-semibold">{s.store_name}</h3><p className="line-clamp-1 text-[15px] text-mute">{s.tagline}</p><p className="num mt-2 text-sm text-mute">{num(s.n)} products, {num(s.sold)} sold</p></div></Link>))}</div></Section>}

      {seen.length > 0 && <Section title="Recently viewed">{rail(seen)}</Section>}

      <section className="wrap mt-16"><div className="grid overflow-hidden hero rounded-3xl lg:grid-cols-[1.3fr_1fr]">
        <div className="p-8 sm:p-12"><h2 className="max-w-lg text-4xl sm:text-5xl">You can build it. Sell it.</h2><p className="mt-4 max-w-md text-lg text-white/85">Orders, advances, buyer chat, GST invoices and Razorpay payments are handled for you. {cfg.sellerFee > 0 && `One registration fee of ${inr(cfg.sellerFee)}, never again.`}</p><Link href="/sell" className="btn-brand mt-7">Open your store <ArrowRight size={18} /></Link></div>
        <div className="flex items-center justify-center gap-10 px-6 py-10 max-lg:hidden"><Chip name="Your app here" maker="Your name" palette={11} pattern="radar" w={170} /><Chip name="Version two" maker="Your name" palette={6} pattern="circuit" w={116} /></div>
      </div></section>

      <section className="wrap mt-12 grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-4">
        {([[MessagesSquare, 'Talk to the maker', 'Every order has its own chat for questions, files and links.'], [ReceiptIndianRupee, 'GST invoice', 'Add your GSTIN at checkout and print the invoice any time.'], [RotateCcw, `${cfg.refundDays}-day refunds`, 'If it does not work for you, ask for your money back.'], [ShieldCheck, 'Safe payments', 'UPI, cards and net banking through Razorpay.']] as const).map(([I, t, b]) => <div key={t} className="flex gap-4"><I className="mt-1 shrink-0 text-link" size={26} strokeWidth={1.7} /><div><h3 className="text-lg font-semibold">{t}</h3><p className="text-[15px] text-mute">{b}</p></div></div>)}
      </section>
    </>
  )
}
