'use client'
import Link from 'next/link'
import { useId, useState } from 'react'
import { ArrowRight, MessageSquare } from 'lucide-react'
import { openChat } from '@/actions/project'
import { inr, off, term } from '@/lib/format'
import { ActBtn, AddBtn, Countdown } from './client'

type Plan = { id: number; name: string; price: number; mrp: number; term_days: number | null; seats: number; perks: string }
export function Buy({ plans, blocked, dealEnds, bar, children, custom, productId }: { bar?: boolean; custom?: number; productId: number; plans: Plan[]; blocked?: string; dealEnds?: string; children?: React.ReactNode }) {
  const group = useId(), [id, set] = useState(plans[Math.min(1, plans.length - 1)]?.id), p = plans.find((x) => x.id === id) ?? plans[0]
  if (!p) return <div className="card p-6 text-mute">No plans on sale right now.</div>
  const o = off(p.price, p.mrp), now = custom ? Math.min(p.price, Math.max(100, Math.round((p.price * custom) / 1000000) * 100)) : 0
  return (
    <div className="card overflow-hidden shadow-lift">
      {dealEnds && <div className="flex justify-between bg-brand px-5 py-2.5 font-semibold text-[#0a1033]"><span>Deal price</span><span>Ends in <Countdown to={dealEnds} /></span></div>}
      <div className="p-5">
        <div className="num flex flex-wrap items-baseline gap-x-3"><span className="text-4xl font-bold">{p.price ? inr(p.price) : 'Free'}</span>{o > 0 && <><s className="text-lg text-mute">{inr(p.mrp)}</s><span className="text-lg font-semibold text-ok">{o}% off</span></>}</div>
        <p className="text-sm text-mute">GST included. No auto-renewal.</p>
        {custom && p.price > 0 && <div key={p.id} className="pop num mt-4 grid grid-cols-2 overflow-hidden rounded-xl border border-line"><div className="bg-oksoft p-3.5"><span className="block text-sm text-ok">Pay now</span><b className="text-xl">{inr(now)}</b></div><div className="p-3.5"><span className="block text-sm text-mute">After delivery</span><b className="text-xl">{inr(p.price - now)}</b></div></div>}
        <fieldset className="mt-5 space-y-2"><legend className="label">Choose a plan</legend>{plans.map((x) => (
          <label key={x.id} className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3.5 transition ${x.id === p.id ? 'border-link bg-link/6 ring-1 ring-link' : 'border-line hover:border-mute'}`}><input type="radio" name={group} className="size-4 accent-[#3350e8]" checked={x.id === p.id} onChange={() => set(x.id)} /><span className="flex-1"><span className="block font-semibold">{x.name}</span><span className="block text-sm text-mute">{x.term_days ? `Valid for ${term(x.term_days)}` : 'Never expires'}, {x.seats} {x.seats === 1 ? 'device' : 'devices'}</span></span><span className="num font-semibold">{x.price ? inr(x.price) : 'Free'}</span></label>))}</fieldset>
        {p.perks && <ul className="mt-4 space-y-1 text-[15px]">{p.perks.split('\n').filter(Boolean).map((k) => <li key={k} className="flex gap-2"><span className="text-ok">✓</span>{k}</li>)}</ul>}
        {blocked ? <p className="mt-5 rounded-xl bg-warnsoft p-3.5 font-medium text-warn">{blocked}</p> : <div className="mt-5 grid gap-2.5">{custom ? <><Link href={`/start/${p.id}`} className="btn-brand min-h-13 w-full text-lg">Describe and order<ArrowRight size={19} /></Link><ActBtn action={openChat.bind(null, productId)} className="btn-line w-full"><MessageSquare size={18} />Chat with the maker</ActBtn></> : <><AddBtn planId={p.id} buy className="btn-brand min-h-13 w-full text-lg">{p.price ? 'Buy now' : 'Get it free'}</AddBtn><AddBtn planId={p.id} className="btn-line w-full" /><ActBtn action={openChat.bind(null, productId)} className="btn-line w-full"><MessageSquare size={18} />Chat with the maker</ActBtn></>}</div>}
        {children}
      </div>
      {bar && !blocked && <div className="fixed inset-x-0 bottom-[calc(60px+env(safe-area-inset-bottom))] z-30 flex items-center gap-3 border-t border-line bg-card/95 px-4 py-2.5 backdrop-blur md:bottom-0 lg:hidden"><div className="min-w-0 flex-1 leading-tight"><b className="num block text-xl">{p.price ? inr(p.price) : 'Free'}</b><span className="block truncate text-sm text-mute">{p.name === term(p.term_days) ? `${p.name} licence` : `${p.name}, ${term(p.term_days)}`}</span></div>{custom ? <Link href={`/start/${p.id}`} className="btn-brand px-6">Describe and order</Link> : <><AddBtn planId={p.id} className="btn-line px-4!"><span className="sr-only">Add to cart</span></AddBtn><AddBtn planId={p.id} buy className="btn-brand px-7">{p.price ? 'Buy now' : 'Get it'}</AddBtn></>}</div>}
    </div>
  )
}
