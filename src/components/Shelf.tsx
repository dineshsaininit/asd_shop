'use client'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { inr, off } from '@/lib/format'
import { Box } from './Box'

type P = { slug: string; name: string; tagline: string; store_name: string; palette: number; pattern: string; price: number; mrp: number; category: string }
/** The hero shelf. One box at a time turns to face you; hover or focus picks your own. */
export function Shelf({ items }: { items: P[] }) {
  const [at, set] = useState(Math.min(2, items.length - 1)), [hold, setHold] = useState(false), x0 = useRef<number | null>(null)
  useEffect(() => {
    if (hold || items.length < 2 || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const t = setInterval(() => set((a) => (a + 1) % items.length), 3400)
    return () => clearInterval(t)
  }, [hold, items.length])
  const p = items[at], n = items.length
  const turn = (d: number) => set((a) => (a + d + n) % n)
  if (!p) return null
  return (
    <div onMouseEnter={() => setHold(true)} onMouseLeave={() => setHold(false)} onFocus={() => setHold(true)} onBlur={() => setHold(false)}>
      <div className="relative mt-8 h-[236px] touch-pan-y overflow-x-clip md:hidden" aria-roledescription="carousel" onPointerDown={(e) => { x0.current = e.clientX; setHold(true) }} onPointerUp={(e) => { const d = e.clientX - (x0.current ?? e.clientX); x0.current = null; if (Math.abs(d) > 30) turn(d < 0 ? 1 : -1) }} onPointerCancel={() => { x0.current = null }}>
        {items.map((x, i) => {
          let o = i - at
          if (o > n / 2) o -= n
          if (o < -n / 2) o += n
          const a = Math.abs(o)
          return (
            <Link key={x.slug} href={`/p/${x.slug}`} draggable={false} aria-label={x.name} tabIndex={o ? -1 : 0} aria-hidden={o ? true : undefined} onClick={(e) => { if (o) { e.preventDefault(); set(i) } }} className="absolute bottom-0 left-1/2 select-none" style={{ transform: `translateX(calc(-50% + ${o * 31}vw)) scale(${a === 0 ? 1 : a === 1 ? 0.7 : 0.5})`, transformOrigin: 'bottom', opacity: a > 2 ? 0 : 1, zIndex: 5 - a, pointerEvents: a > 1 ? 'none' : undefined, transition: 'transform .55s cubic-bezier(.2,.9,.25,1), opacity .3s' }}>
              <Box {...x} maker={x.store_name} w={158} ry={o === 0 ? 12 : o < 0 ? 40 : 28} />
            </Link>
          )
        })}
      </div>
      <div className="hidden items-end justify-between gap-1 overflow-x-clip md:flex px-3 pt-20 sm:px-8 [--bw:clamp(74px,9.2vw,132px)]">
        {items.map((x, i) => (
          <Link key={x.slug} href={`/p/${x.slug}`} aria-label={x.name} onMouseEnter={() => set(i)} onFocus={() => set(i)} className={`drop shrink-0 ${i > 3 ? 'max-md:hidden' : ''} ${i > 5 ? 'max-lg:hidden' : ''}`} style={{ '--i': i } as React.CSSProperties}>
            <div style={{ transform: at === i ? 'translateY(-16px) scale(1.17)' : 'none', transformOrigin: 'bottom', transition: 'transform .6s cubic-bezier(.2,.9,.25,1)' }}><Box {...x} maker={x.store_name} w="var(--bw)" ry={at === i ? 6 : 32} /></div>
          </Link>
        ))}
      </div>
      <div className="plank relative z-[-1] mt-[-3px]" />
      <div className="mt-6 flex justify-center gap-0.5 md:hidden">{items.map((x, i) => <button key={x.slug} type="button" aria-label={`Show ${x.name}`} aria-current={i === at || undefined} onClick={() => { set(i); setHold(true) }} className="grid h-7 place-items-center px-1"><span className={`block h-1.5 rounded-full transition-all ${i === at ? 'w-7 bg-gold' : 'w-1.5 bg-white/35'}`} /></button>)}</div>
      <div key={p.slug} className="pop mt-3 flex md:mt-7 min-h-20 flex-wrap items-center justify-between gap-x-8 gap-y-3">
        <div className="min-w-0"><p className="text-xl font-bold">{p.name} <span className="font-medium text-white/65">by {p.store_name}</span></p><p className="text-white/80">{p.tagline}</p></div>
        <Link href={`/p/${p.slug}`} className="btn bg-white/12 text-white hover:bg-white/20 max-md:w-full max-md:bg-gold max-md:text-[#25091c]"><span className="num">{p.price ? inr(p.price) : 'Free'}</span>{off(p.price, p.mrp) > 0 && <span className="text-gold max-md:text-[#25091c]">{off(p.price, p.mrp)}% off</span>}<ArrowRight size={18} /></Link>
      </div>
    </div>
  )
}
