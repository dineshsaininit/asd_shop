import Link from 'next/link'
import { BadgeCheck, Star } from 'lucide-react'
import type { Row } from '@/lib/db'
import { inr, num, off } from '@/lib/format'
import { Chip } from './Chip'
import { AddBtn, CompareBtn, Countdown, Wish } from './client'

export { ICONS } from './icons'
export function Logo({ sub, light = true }: { sub?: string; light?: boolean }) {
  return <span className={`inline-flex items-center gap-2.5 ${light ? 'text-white' : 'text-ink'}`}><svg width="34" height="34" viewBox="0 0 34 34" aria-hidden><rect x="1" y="3" width="32" height="28" rx="7" fill="#ff8b5e" /><path d="M1 10 a7 7 0 0 1 7-7 h18 a7 7 0 0 1 7 7z" fill="#ffd0b8" /><path d="M9 15.500 L14.500 20.500 L9 25.500 M17.500 25.500 H25" stroke="#0a1033" strokeWidth="3.200" strokeLinecap="round" strokeLinejoin="round" fill="none" /></svg><span className="text-[23px] leading-none font-extrabold tracking-tight whitespace-nowrap" style={{ fontStretch: '125%' }}>ASD Shop{sub && <span className="block pt-1 text-[13px] font-medium tracking-normal opacity-75" style={{ fontStretch: '100%' }}>{sub}</span>}</span></span>
}
export function Rating({ v, n }: { v: number; n: number }) {
  if (!n) return <span className="text-sm text-mute">No reviews yet</span>
  return <span className="num inline-flex items-center gap-1.5 text-sm text-mute"><span className="pill bg-[#0b7446] text-white">{v.toFixed(1)}<Star size={11} className="fill-white" /></span>{num(n)}</span>
}
export const Stars = ({ v }: { v: number }) => <span className="inline-flex" role="img" aria-label={`${v} out of 5 stars`}>{[1, 2, 3, 4, 5].map((i) => <Star key={i} size={16} className={i <= v ? 'fill-star text-star' : 'text-line'} />)}</span>
export function Price({ price, mrp, big }: { price: number; mrp: number; big?: boolean }) {
  const o = off(price, mrp)
  return <span className="num inline-flex flex-wrap items-baseline gap-x-2"><span className={big ? 'text-4xl font-bold' : 'text-lg font-bold sm:text-xl'}>{price ? inr(price) : 'Free'}</span>{o > 0 && <><s className={`text-mute ${big ? 'text-lg' : 'text-[15px]'}`}>{inr(mrp)}</s><span className={`font-semibold text-ok ${big ? 'text-lg' : 'text-[15px]'}`}>{o}% off</span></>}</span>
}
export function Card({ p, wished, className = '' }: { p: Row; wished?: boolean; className?: string }) {
  return (
    <article className={`card lift group relative flex flex-col overflow-hidden ${className}`}>
      <Link href={`/p/${p.slug}`} className="pull flex flex-1 flex-col">
        <div className="stage relative grid h-46 place-items-center pt-3 [--cw:98px] sm:h-60 sm:[--cw:128px]">
          <Chip name={p.name} maker={p.store_name} palette={p.palette} pattern={p.pattern} w="var(--cw)" />
          {p.deal_ends_at && <span className="pill absolute top-3 left-3 z-10 bg-[#0a1033] text-white"><span className="max-sm:sr-only">Ends in</span> <Countdown to={new Date(p.deal_ends_at).toISOString()} /></span>}
        </div>
        <div className="flex flex-1 flex-col px-3 pt-3 sm:px-4 sm:pt-4">
          <h3 className="line-clamp-1 font-semibold sm:text-lg">{p.name}</h3>
          <p className="mt-1 line-clamp-2 max-sm:hidden min-h-11 text-[15px] leading-snug text-mute">{p.tagline}</p>
          <div className="mt-2"><Rating v={p.rating_avg} n={p.rating_count} /></div>
          <div className="mt-1.5 sm:mt-2">{p.plan_count > 1 && <span className="mr-1.5 text-sm text-mute max-sm:hidden">from</span>}<Price price={p.price} mrp={p.mrp} /></div>
        </div>
      </Link>
      <div className="flex items-center justify-between gap-2 px-3 pt-2.5 pb-3 sm:px-4 sm:pt-3 sm:pb-4">
        {p.sold_out ? <span className="text-sm font-semibold text-bad">Out of keys</span> : p.custom ? <Link href={`/start/${p.plan_id}`} className="btn-line btn-sm max-sm:w-full max-sm:min-h-10">Order</Link> : <AddBtn planId={p.plan_id} className="btn-line btn-sm max-sm:w-full max-sm:min-h-10">Add</AddBtn>}
        <CompareBtn item={{ id: p.id, name: p.name, palette: p.palette, pattern: p.pattern }} className="max-sm:hidden" />
      </div>
      <Wish id={p.id} on={wished} className="absolute top-3 right-3" />
    </article>
  )
}
const TONE: Record<string, string> = {
  live: 'ok', approved: 'ok', paid: 'ok', active: 'ok', answered: 'ok', done: 'ok', advance_due: 'warn', new: 'warn', building: 'warn', delivered: 'ok', refunded: 'mute', pending: 'warn', requested: 'warn', created: 'warn', refund_requested: 'warn', refunding: 'warn', awaiting_key: 'warn', open: 'warn', unpaid: 'warn', partial_refund: 'mute',
  rejected: 'bad', suspended: 'bad', failed: 'bad', revoked: 'bad',
}
const SAY: Record<string, string> = { refund_requested: 'Refund requested', refunding: 'Refunding', awaiting_key: 'Waiting for key', done: 'Completed', advance_due: 'Advance due', new: 'Waiting for maker', building: 'Being built', delivered: 'Ready, balance due', partial_refund: 'Partly refunded', created: 'Payment due', unpaid: 'Fee unpaid', pending: 'In review', archived: 'Off sale' }
export function Status({ s }: { s: string }) {
  const t = { ok: 'bg-oksoft text-ok', warn: 'bg-warnsoft text-warn', bad: 'bg-badsoft text-bad', mute: 'bg-soft text-mute' }[TONE[s] ?? 'mute']
  return <span className={`pill ${t}`}>{SAY[s] ?? s[0].toUpperCase() + s.slice(1)}</span>
}
export const Verified = () => <BadgeCheck size={17} className="inline text-link" aria-label="Verified store" />
export function Empty({ title, children }: { title: string; children?: React.ReactNode }) {
  return <div className="card flex flex-col items-center px-6 py-14 text-center"><div className="mb-6 opacity-40 grayscale"><Chip name="Empty" palette={9} pattern="matrix" w={70} /></div><h2 className="text-xl">{title}</h2>{children && <div className="mt-2 max-w-md text-mute">{children}</div>}</div>
}
export function Head({ title, sub, children }: { title: string; sub?: React.ReactNode; children?: React.ReactNode }) {
  return <div className="mb-6 flex flex-wrap items-end justify-between gap-4"><div><h1 className="text-3xl">{title}</h1>{sub && <p className="mt-1.5 text-mute">{sub}</p>}</div>{children && <div className="flex flex-wrap gap-2">{children}</div>}</div>
}
export function Stat({ label, value, note, href }: { label: string; value: React.ReactNode; note?: React.ReactNode; href?: string }) {
  const c = <><div className="text-[15px] text-mute">{label}</div><div className="num mt-1 text-2xl font-bold sm:text-3xl">{value}</div>{note && <div className="mt-1 text-sm text-mute">{note}</div>}</>
  return href ? <Link href={href} className="card block p-4 transition sm:p-5 hover:shadow-lift">{c}</Link> : <div className="card p-4 sm:p-5">{c}</div>
}
export function Field({ label, hint, children, className = '' }: { label: string; hint?: string; children: React.ReactNode; className?: string }) {
  return <label className={`block ${className}`}><span className="label">{label}</span>{children}{hint && <span className="hint block">{hint}</span>}</label>
}
export const Tabs = ({ items, at, href }: { items: [string, string, number?][]; at: string; href: (k: string) => string }) => (
  <nav className="mb-5 flex gap-1.5 overflow-x-auto">{items.map(([k, l, n]) => <Link key={k} href={href(k)} aria-current={k === at ? 'page' : undefined} className={`flex min-h-10 items-center gap-2 rounded-lg px-4 font-semibold whitespace-nowrap ${k === at ? 'bg-deep text-white dark:bg-deep2' : 'text-mute hover:bg-soft hover:text-ink'}`}>{l}{n ? <span className="num rounded bg-brand px-1.5 text-sm text-[#0a1033]">{n}</span> : null}</Link>)}</nav>
)
export const Table = ({ head, children }: { head: string[]; children: React.ReactNode }) => <div className="card overflow-x-auto"><table className="tbl"><thead><tr>{head.map((h, i) => <th key={i}>{h}</th>)}</tr></thead><tbody>{children}</tbody></table></div>
export const Mini = ({ p }: { p: Row }) => <div className="w-9 shrink-0 pl-1"><Chip name={p.name} palette={p.palette} pattern={p.pattern} w={30} /></div>
