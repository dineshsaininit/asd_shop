import Link from 'next/link'
import { cookies } from 'next/headers'
import { ArrowRight, MessagesSquare, ReceiptIndianRupee, RotateCcw, ShieldCheck } from 'lucide-react'
import { Flow } from '@/components/Flow'
import { Chip, Cover } from '@/components/Chip'
import { CopyBtn } from '@/components/client'
import { Card, ICONS, Price, Rating } from '@/components/ui'
import { getUser } from '@/lib/auth'
import { cardsByIds, homeRows } from '@/lib/catalog'
import { q, type Row } from '@/lib/db'
import { inr, num } from '@/lib/format'
import { categories, settings } from '@/lib/settings'

const Section = ({ title, sub, href, children }: { title: string; sub?: string; href?: string; children: React.ReactNode }) => (
  <section className="wrap mt-12 sm:mt-14"><div className="mb-4 flex items-end justify-between gap-4"><div><h2 className="text-2xl">{title}</h2>{sub && <p className="mt-1 text-mute">{sub}</p>}</div>{href && <Link href={href} className="link flex shrink-0 items-center gap-1">See all <ArrowRight size={16} /></Link>}</div>{children}</section>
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
  const rail = (l: Row[]) => <div className="rail">{l.map((p) => <Card key={p.id} p={p} wished={wished.has(p.id)} className="w-[172px] sm:w-[264px]" />)}</div>
  const [first, ...rest] = rows.top
  return (
    <>
      <section className="wrap pt-10 sm:pt-14">
        <div className="mb-8 grid items-end gap-6 sm:mb-10 lg:grid-cols-[1.35fr_1fr]">
          <h1 className="rise max-w-2xl text-[clamp(2.3rem,5vw,3.6rem)] leading-[1.06]">Software built for the way you work</h1>
          <div className="rise" style={{ '--i': 1 } as React.CSSProperties}><p className="max-w-md text-lg text-mute">Tell an independent maker what your business needs. Start with {cfg.advanceBps / 100}% and pay the rest when it is ready.</p><div className="mt-5 flex flex-wrap gap-3"><Link href="/search" className="btn-brand">Browse software</Link><Link href="/sell" className="btn-line">Sell software</Link></div></div>
        </div>
        <Flow pct={cfg.advanceBps / 100} />
      </section>

      <Section title="Browse by category"><div className="grid grid-cols-3 gap-2.5 sm:gap-3 lg:grid-cols-9">
        {cats.map((c) => { const I = ICONS[c.icon] ?? ICONS.box, n = counts.find((x) => x.id === c.id)?.n ?? 0; return <Link key={c.id} href={`/search?category=${c.slug}`} className="card lift flex min-h-28 flex-col justify-between gap-3 p-3 sm:p-3.5"><I size={22} strokeWidth={1.8} className="text-link" /><span className="text-sm leading-tight font-semibold">{c.name}{n > 0 && <span className="num mt-0.5 block font-normal text-mute">{num(n)}</span>}</span></Link> })}
      </div></Section>

      {rows.featured.length > 0 && <Section title="Featured" href="/search"><div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">{rows.featured.slice(0, 8).map((p) => <Card key={p.id} p={p} wished={wished.has(p.id)} />)}</div></Section>}

      {rows.deals.length > 0 && <Section title="Deals ending soon" sub="Prices go back up when the clock runs out" href="/search?deals=1">{rail(rows.deals)}</Section>}

      {coupons.length > 0 && <Section title="Coupons"><div className="grid gap-3 md:grid-cols-3">{coupons.map((c) => (
        <div key={c.code} className="flex items-center justify-between gap-4 rounded-2xl border border-dashed border-line2 bg-card p-5">
          <div><p className="text-xl font-semibold">{c.kind === 'percent' ? `${c.value}% off` : `${inr(c.value)} off`}</p><p className="text-[15px] text-mute">{c.min_total ? `On orders over ${inr(c.min_total)}` : 'On any order'}{c.max_discount ? `, up to ${inr(c.max_discount)}` : ''}</p></div>
          <CopyBtn text={c.code} label={c.code} />
        </div>))}</div></Section>}

      {first && rest.length > 3 && <Section title="Best sellers" href="/search?sort=popular">
        <div className="grid gap-4 lg:grid-cols-[1.15fr_1fr_1fr]">
          <Link href={`/p/${first.slug}`} className="pull card lift flex flex-col overflow-hidden lg:row-span-3"><Cover palette={first.palette} pattern={first.pattern} image={first.image} className="min-h-56 w-full flex-1 border-b border-line" /><div className="p-5"><h3 className="text-xl font-semibold">{first.name}</h3><p className="mt-1 text-mute">{first.tagline}</p><div className="mt-3 flex items-center justify-between"><Price price={first.price} mrp={first.mrp} /><span className="num text-sm text-mute">{num(first.sold)} sold</span></div></div></Link>
          {rest.slice(0, 6).map((p) => <Link key={p.id} href={`/p/${p.slug}`} className="card lift flex items-center gap-4 p-4"><Chip palette={p.palette} pattern={p.pattern} w={56} /><div className="min-w-0"><h3 className="truncate font-semibold">{p.name}</h3><p className="truncate text-sm text-mute">{p.store_name}</p><div className="mt-1 flex flex-wrap items-center gap-x-3"><Price price={p.price} mrp={p.mrp} /><Rating v={p.rating_avg} n={p.rating_count} /></div></div></Link>)}
        </div></Section>}

      {rows.fresh.length > 0 && <Section title="Just arrived" href="/search?sort=new">{rail(rows.fresh)}</Section>}

      {stores.length > 0 && <Section title="Stores"><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{stores.map((s) => (
        <Link key={s.slug} href={`/store/${s.slug}`} className="card lift p-4"><div className="flex gap-2">{s.names.map((n: string, i: number) => <Chip key={n} palette={s.pals[i]} pattern={s.pats[i]} w={40} />)}</div><h3 className="mt-4 font-semibold">{s.store_name}</h3><p className="line-clamp-1 text-[15px] text-mute">{s.tagline}</p><p className="num mt-1 text-sm text-mute">{num(s.n)} {s.n === 1 ? 'product' : 'products'}, {num(s.sold)} sold</p></Link>))}</div></Section>}

      {seen.length > 0 && <Section title="Recently viewed">{rail(seen)}</Section>}

      <section className="wrap mt-14"><div className="card grid items-center gap-8 p-6 sm:p-10 lg:grid-cols-[1.3fr_1fr]">
        <div><h2 className="text-3xl">Sell the software you build</h2><p className="mt-3 max-w-lg text-mute">Orders, advances, buyer chat, GST invoices and Razorpay payments are handled for you. {cfg.sellerFee > 0 && `Registration costs ${inr(cfg.sellerFee)}, once.`}</p><Link href="/sell" className="btn-deep mt-6">Open your store <ArrowRight size={17} /></Link></div>
        <dl className="num space-y-2.5 rounded-xl bg-soft p-5"><div className="flex justify-between"><dt>Buyer pays</dt><dd>{inr(500000)}</dd></div><div className="flex justify-between text-mute"><dt>Our {cfg.commissionBps / 100}%</dt><dd>−{inr(50 * cfg.commissionBps)}</dd></div><div className="flex justify-between border-t border-line2 pt-2.5 text-lg font-semibold"><dt>You keep</dt><dd>{inr(500000 - 50 * cfg.commissionBps)}</dd></div></dl>
      </div></section>

      <section className="wrap mt-12 grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-4">
        {([[MessagesSquare, 'Talk to the maker', 'Every order has its own chat for questions, files and links.'], [ReceiptIndianRupee, 'GST invoice', 'Add your GSTIN at checkout and print the invoice any time.'], [RotateCcw, `${cfg.refundDays}-day refunds`, 'If it does not work for you, ask for your money back.'], [ShieldCheck, 'Safe payments', 'UPI, cards and net banking through Razorpay.']] as const).map(([I, t, b]) => <div key={t} className="flex gap-4"><I className="mt-1 shrink-0 text-link" size={22} strokeWidth={1.8} /><div><h3 className="font-semibold">{t}</h3><p className="text-[15px] text-mute">{b}</p></div></div>)}
      </section>
    </>
  )
}
