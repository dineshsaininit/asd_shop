import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { cache } from 'react'
import { Check, ExternalLink, KeyRound, RotateCcw, ReceiptIndianRupee } from 'lucide-react'
import { askQuestion, writeReview } from '@/actions/shop'
import { Chip } from '@/components/Chip'
import { Buy } from '@/components/Buy'
import { CompareBtn, Form, Remember, StarInput, Submit, Wish } from '@/components/client'
import { Card, Rating, Stars, Status, Verified } from '@/components/ui'
import { getUser } from '@/lib/auth'
import { alsoBought, product, related } from '@/lib/catalog'
import { one, q } from '@/lib/db'
import { ago, day, num } from '@/lib/format'
import { settings } from '@/lib/settings'

const load = cache(product)
type P = { params: Promise<{ slug: string }> }
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const d = await load((await params).slug)
  return d && d.p.status === 'live' ? { title: d.p.name, description: d.p.tagline } : { title: 'Product', robots: 'noindex' }
}
export default async function Page({ params }: P) {
  const [d, u, cfg] = await Promise.all([load((await params).slug), getUser(), settings()])
  if (!d) notFound()
  const { p, plans, reviews, questions, releases, stars } = d, live = p.status === 'live' && p.seller_status === 'approved', own = u?.id === p.seller_user
  if (!live && !own && u?.role !== 'admin') notFound()
  const [rel, also, wish, bought] = await Promise.all([related(p.category_id, p.id), alsoBought(p.id), u ? one('select 1 x from wishlist where user_id=$1 and product_id=$2', [u.id, p.id]) : null,
    u ? one("select 1 x from order_items i join orders o on o.id=i.order_id where o.user_id=$1 and i.product_id=$2 and i.status='active'", [u.id, p.id]) : null])
  if (live && !own) void q("insert into product_views (product_id,day) values ($1,(now() at time zone 'Asia/Kolkata')::date) on conflict (product_id,day) do update set n=product_views.n+1", [p.id]).catch(() => {})
  const mine = reviews.find((r) => r.user_id === u?.id), blocked = !live ? 'This is a preview. The listing is not live yet.' : own ? 'This is your own product.' : p.sold_out ? 'The maker has run out of licence keys. Save it and check back soon.' : undefined
  const H = ({ children, id }: { children: React.ReactNode; id?: string }) => <h2 id={id} className="mb-4 scroll-mt-40 text-2xl">{children}</h2>
  const ld = { '@context': 'https://schema.org', '@type': 'SoftwareApplication', name: p.name, description: p.tagline, operatingSystem: p.platforms.join(', '), applicationCategory: p.category, ...(p.rating_count && { aggregateRating: { '@type': 'AggregateRating', ratingValue: p.rating_avg.toFixed(1), reviewCount: p.rating_count } }), offers: plans.map((x) => ({ '@type': 'Offer', price: x.price / 100, priceCurrency: 'INR', name: x.name })) }
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, '\\u003c') }} />
      {live && <Remember id={p.id} />}
      <div className="wrap pt-6">
        <nav aria-label="Breadcrumb" className="mb-4 text-[15px] text-mute"><Link href="/" className="hover:underline">Home</Link> / <Link href={`/search?category=${p.category_slug}`} className="hover:underline">{p.category}</Link> / <span className="text-ink">{p.name}</span></nav>
        <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_390px]">
          <div className="min-w-0">
            <div className="stage pull relative grid place-items-center overflow-hidden rounded-3xl border border-line py-10 [--cw:190px] sm:py-16 sm:[--cw:250px]"><Chip name={p.name} maker={p.store_name} palette={p.palette} pattern={p.pattern} w="var(--cw)" />{!live && <div className="absolute top-4 left-4"><Status s={p.status} /></div>}<Wish id={p.id} on={Boolean(wish)} className="absolute top-4 right-4" /></div>
            {p.images.length > 0 && <div className="rail mt-4">{p.images.map((i: string, n: number) => <a key={i} href={`/media/${i}`} target="_blank" rel="noreferrer">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/media/${i}`} alt={`${p.name} screenshot ${n + 1}`} loading="lazy" className="h-56 rounded-xl border border-line object-cover" /></a>)}</div>}
            <div className="mt-6 sm:mt-8"><h1 className="text-4xl sm:text-5xl">{p.name}</h1><p className="mt-3 max-w-2xl text-lg leading-snug text-mute sm:text-xl">{p.tagline}</p>
              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2"><a href="#reviews"><Rating v={p.rating_avg} n={p.rating_count} /></a>{p.sold > 0 && <span className="num text-mute">{num(p.sold)} sold</span>}<span>by <Link href={`/store/${p.seller_slug}`} className="link">{p.store_name}</Link> <Verified /></span><CompareBtn item={{ id: p.id, name: p.name, palette: p.palette, pattern: p.pattern }} /></div></div>
            <div className="mt-6 lg:hidden"><Buy bar custom={p.custom ? cfg.advanceBps : undefined} productId={p.id} plans={plans as never} blocked={blocked} dealEnds={p.on_deal ? new Date(p.deal_ends_at).toISOString() : undefined} /></div>
            {p.features.length > 0 && <section className="mt-10"><H>What you get</H><ul className="grid gap-x-8 gap-y-3 sm:grid-cols-2">{p.features.map((f: string) => <li key={f} className="flex gap-3"><span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-oksoft text-ok"><Check size={13} strokeWidth={3} /></span>{f}</li>)}</ul></section>}
            <section className="mt-10"><H>About {p.name}</H><div className="max-w-[68ch] whitespace-pre-line">{p.description}</div></section>
            <section className="mt-10"><H>Details</H><dl className="card divide-y divide-line">{([['Runs on', p.platforms.join(', ')], ['Version', p.version], ['Delivery', p.custom ? 'Made for you, delivered in your order page' : { license: 'Licence key', download: 'Download and licence key', saas: 'Online account and activation key' }[p.delivery as string]], ['Needs', p.requirements], ['Last updated', day(p.updated_at)]] as [string, string][]).filter(([, v]) => v).map(([k, v]) => <div key={k} className="grid grid-cols-[130px_1fr] gap-4 px-5 py-3"><dt className="text-mute">{k}</dt><dd>{v}</dd></div>)}</dl>
              <div className="mt-4 flex flex-wrap gap-3">{p.demo_url && <a className="btn-line" href={p.demo_url} target="_blank" rel="noopener nofollow">Try the demo <ExternalLink size={16} /></a>}{p.docs_url && <a className="btn-line" href={p.docs_url} target="_blank" rel="noopener nofollow">Documentation <ExternalLink size={16} /></a>}</div></section>
            {releases.length > 0 && <section className="mt-10"><H>What&apos;s new</H><ol className="space-y-4 border-l-2 border-line pl-5">{releases.map((r) => <li key={r.id}><p className="font-semibold">Version {r.version} <span className="font-normal text-mute">{day(r.created_at)}</span></p><p className="whitespace-pre-line text-mute">{r.notes}</p></li>)}</ol></section>}

            <section className="mt-12"><H id="reviews">Reviews</H>
              {p.rating_count > 0 && <div className="card mb-5 flex flex-wrap items-center gap-10 p-6"><div><p className="num text-5xl font-bold">{p.rating_avg.toFixed(1)}</p><Stars v={Math.round(p.rating_avg)} /><p className="num text-sm text-mute">{num(p.rating_count)} reviews</p></div><div className="min-w-52 flex-1 space-y-1.5">{[5, 4, 3, 2, 1].map((s) => { const n = stars.find((x) => x.rating === s)?.n ?? 0; return <div key={s} className="num flex items-center gap-3 text-sm"><span className="w-3">{s}</span><div className="h-2 flex-1 overflow-hidden rounded-full bg-soft"><div className="h-full rounded-full bg-brand" style={{ width: `${(n / p.rating_count) * 100}%` }} /></div><span className="w-8 text-right text-mute">{n}</span></div> })}</div></div>}
              {bought && <details className="card mb-5 p-5" open={!mine}><summary className="font-semibold">{mine ? 'Change your review' : 'Write a review'}</summary><Form action={writeReview.bind(null, p.id)} className="mt-4 space-y-3"><StarInput value={mine?.rating} /><input name="title" className="field" placeholder="Sum it up in a few words" aria-label="Title" defaultValue={mine?.title} /><textarea name="body" className="field" placeholder="What worked well? What didn't?" aria-label="Review" required minLength={10} defaultValue={mine?.body} /><Submit>Post review</Submit></Form></details>}
              <div className="space-y-6">{reviews.map((r) => <article key={r.id}><div className="flex flex-wrap items-center gap-x-3"><Stars v={r.rating} /><b>{r.title}</b></div><p className="mt-1">{r.body}</p><p className="mt-1 text-sm text-mute">{r.name}, verified buyer, {ago(r.created_at)}</p>{r.reply && <div className="mt-3 rounded-xl bg-soft p-4"><p className="text-sm font-semibold">Reply from {p.store_name}</p><p>{r.reply}</p></div>}</article>)}{!reviews.length && <p className="text-mute">No reviews yet. Buyers can leave the first one.</p>}</div></section>

            <section className="mt-12"><H id="questions">Questions</H>
              {u ? !own && <Form action={askQuestion.bind(null, p.id)} reset className="mb-6 flex gap-2"><input name="body" className="field" placeholder="Ask the maker something" aria-label="Your question" required minLength={8} /><Submit className="btn-deep">Ask</Submit></Form> : <p className="mb-6 text-mute"><Link href={`/login?next=/p/${p.slug}`} className="link">Sign in</Link> to ask a question.</p>}
              <div className="space-y-5">{questions.map((x) => <div key={x.id}><p className="font-semibold">{x.body}</p>{x.answer ? <p className="mt-1">{x.answer}</p> : <p className="mt-1 text-mute">Waiting for an answer</p>}<p className="text-sm text-mute">{x.name}, {ago(x.created_at)}</p></div>)}{!questions.length && <p className="text-mute">No questions yet.</p>}</div></section>
          </div>
          <aside className="sticky top-36 max-lg:hidden"><Buy custom={p.custom ? cfg.advanceBps : undefined} productId={p.id} plans={plans as never} blocked={blocked} dealEnds={p.on_deal ? new Date(p.deal_ends_at).toISOString() : undefined}>
            <ul className="mt-5 space-y-2.5 border-t border-line pt-4 text-[15px]"><li className="flex gap-3"><KeyRound size={18} className="shrink-0 text-link" />{p.custom ? 'Built from your description, unlocked when you pay the balance' : 'Delivered to your library right after payment'}</li>{cfg.refundDays > 0 && <li className="flex gap-3"><RotateCcw size={18} className="shrink-0 text-link" />Refunds within {cfg.refundDays} days</li>}<li className="flex gap-3"><ReceiptIndianRupee size={18} className="shrink-0 text-link" />GST invoice included</li></ul></Buy>
            <Link href={`/store/${p.seller_slug}`} className="card mt-4 flex items-center gap-4 p-5 hover:shadow-lift"><span className="grid size-12 shrink-0 place-items-center rounded-xl text-xl font-bold text-white" style={{ background: `hsl(${p.seller_hue} 60% 32%)` }}>{p.store_name[0]}</span><span className="min-w-0"><span className="block font-semibold">{p.store_name} <Verified /></span><span className="num block text-sm text-mute">{num(p.seller_sold)} sold, here since {new Date(p.seller_since).getFullYear()}</span></span></Link></aside>
        </div>
        {also.length > 0 && <section className="mt-16"><H>Buyers also got</H><div className="rail">{also.map((x) => <Card key={x.id} p={x} className="w-[172px] sm:w-[264px]" />)}</div></section>}
        {rel.length > 0 && <section className="mt-16"><H>More in {p.category}</H><div className="rail">{rel.map((x) => <Card key={x.id} p={x} className="w-[172px] sm:w-[264px]" />)}</div></section>}
      </div>
    </>
  )
}
