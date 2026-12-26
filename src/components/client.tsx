'use client'
import { useRouter, useSearchParams } from 'next/navigation'
import { createContext, useCallback, useContext, useEffect, useRef, useState, useTransition } from 'react'
import { Check, Copy, Heart, Loader2, Minus, Moon, Plus, Scale, Search, ShoppingCart, Star, Sun, X } from 'lucide-react'
import Link from 'next/link'
import type { Result } from '@/lib/act'
import { inr } from '@/lib/format'
import { addToCart, setQty, toggleWish } from '@/actions/shop'
import { Chip } from './Chip'

type Toast = { id: number; msg: string; bad?: boolean }
const Ctx = createContext<(msg: string, bad?: boolean) => void>(() => {})
export const useToast = () => useContext(Ctx)
export function Toaster({ children }: { children: React.ReactNode }) {
  const [list, set] = useState<Toast[]>([])
  const push = useCallback((msg: string, bad?: boolean) => {
    const id = Date.now() + Math.random()
    set((l) => [...l.slice(-2), { id, msg, bad }])
    setTimeout(() => set((l) => l.filter((t) => t.id !== id)), bad ? 6500 : 3500)
  }, [])
  return (
    <Ctx.Provider value={push}>
      {children}
      <div className="noprint pointer-events-none fixed inset-x-0 bottom-36 z-[90] flex flex-col items-center gap-2 px-4 md:bottom-6" role="status" aria-live="polite">
        {list.map((t) => <div key={t.id} className={`pop pointer-events-auto max-w-md rounded-xl px-4 py-3 font-medium shadow-lift ${t.bad ? 'bg-badsoft text-bad border border-bad/30' : 'bg-ink text-bg'}`}>{t.msg}</div>)}
      </div>
    </Ctx.Provider>
  )
}

type Act = (...a: never[]) => Promise<Result>
/** Runs a server action, shows its message, follows its link. */
export function useAct() {
  const [busy, start] = useTransition(), toast = useToast(), router = useRouter()
  const go = useCallback((fn: () => Promise<Result>, then?: (r: Result) => void) => start(async () => {
    let r: Result
    try { r = await fn() } catch { r = { error: 'We could not reach the server. Check your connection and try again.' } }
    if (r.error) toast(r.error, true)
    else if (r.ok) toast(r.ok)
    if (r.go) router.push(r.go)
    then?.(r)
  }), [toast, router])
  return [busy, go] as const
}
export function Form({ action, children, className, reset, onDone }: { action: (fd: FormData) => Promise<Result>; children: React.ReactNode; className?: string; reset?: boolean; onDone?: (r: Result) => void }) {
  const [busy, go] = useAct(), ref = useRef<HTMLFormElement>(null)
  return (
    <form ref={ref} aria-busy={busy} onSubmit={(e) => {
      e.preventDefault()
      const fd = new FormData(e.currentTarget, (e.nativeEvent as SubmitEvent).submitter)
      go(() => action(fd), (r) => { if (!r.error && reset) ref.current?.reset(); onDone?.(r) })
    }}><fieldset disabled={busy} className={`min-w-0 ${className ?? ''}`}>{children}</fieldset></form>
  )
}
export function ActBtn({ action, children, className = 'btn-line', confirm, title }: { action: () => Promise<Result>; children: React.ReactNode; className?: string; confirm?: string; title?: string }) {
  const [busy, go] = useAct()
  return <button type="button" title={title} aria-label={title} className={className} disabled={busy} onClick={() => { if (!confirm || window.confirm(confirm)) go(action) }}>{busy && <Loader2 size={16} className="animate-spin" />}{children}</button>
}
/** A button that opens a small form in a dialog. */
export function Pop({ label, title, className = 'btn-line', children }: { label: React.ReactNode; title: string; className?: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  return (
    <>
      <button type="button" className={className} onClick={() => ref.current?.showModal()}>{label}</button>
      <dialog ref={ref} aria-label={title} onClick={(e) => e.target === ref.current && ref.current?.close()} className="m-auto w-[min(520px,calc(100vw-2rem))] rounded-2xl border border-line bg-card p-0 text-left text-ink shadow-lift backdrop:bg-black/50 open:pop">
        <div className="p-6 whitespace-normal">
          <div className="mb-4 flex items-start justify-between gap-4"><h2 className="text-xl">{title}</h2><button type="button" aria-label="Close" className="-m-2 rounded-lg p-2 hover:bg-soft" onClick={() => ref.current?.close()}><X size={20} /></button></div>
          {children}
        </div>
      </dialog>
    </>
  )
}
export function CloseOnDone({ action, children, className }: { action: (fd: FormData) => Promise<Result>; children: React.ReactNode; className?: string }) {
  const r = useRef<HTMLDivElement>(null)
  return <div ref={r}><Form action={action} className={className} reset onDone={(x) => { if (!x.error) r.current?.closest('dialog')?.close() }}>{children}</Form></div>
}
export function Submit({ children, className = 'btn-brand', name, value }: { children: React.ReactNode; className?: string; name?: string; value?: string }) {
  return <button className={className} name={name} value={value}>{children}</button>
}

export function AddBtn({ planId, buy, className, children }: { planId: number; buy?: boolean; className?: string; children?: React.ReactNode }) {
  const [busy, go] = useAct()
  return <button type="button" disabled={busy} className={className ?? (buy ? 'btn-brand' : 'btn-line')} onClick={() => go(() => addToCart(planId, buy))}>{busy ? <Loader2 size={18} className="animate-spin" /> : !buy && <ShoppingCart size={18} />}{children ?? (buy ? 'Buy now' : 'Add to cart')}</button>
}
export function Wish({ id, on, className = '' }: { id: number; on?: boolean; className?: string }) {
  const [busy, go] = useAct(), [v, set] = useState(Boolean(on))
  useEffect(() => set(Boolean(on)), [on])
  return <button type="button" disabled={busy} aria-pressed={v} aria-label={v ? 'Remove from wishlist' : 'Save to wishlist'} className={`grid size-9 place-items-center rounded-full border border-line bg-card transition hover:border-line2 ${className}`} onClick={() => go(() => toggleWish(id), (r) => !r.error && set(!v))}><Heart size={18} className={v ? 'fill-bad text-bad' : 'text-mute'} /></button>
}
export function Qty({ planId, qty }: { planId: number; qty: number }) {
  const [busy, go] = useAct(), b = 'grid size-10 place-items-center hover:bg-soft disabled:opacity-40'
  return <div className="inline-flex items-center overflow-hidden rounded-xl border border-line"><button type="button" aria-label="One less" className={b} disabled={busy || qty <= 1} onClick={() => go(() => setQty(planId, qty - 1))}><Minus size={16} /></button><span className="num min-w-8 text-center font-semibold">{qty}</span><button type="button" aria-label="One more" className={b} disabled={busy || qty >= 50} onClick={() => go(() => setQty(planId, qty + 1))}><Plus size={16} /></button></div>
}
export function CopyBtn({ text, label = 'Copy' }: { text: string; label?: string }) {
  const [ok, set] = useState(false)
  return <button type="button" className="btn-line btn-sm" onClick={async () => { await navigator.clipboard.writeText(text); set(true); setTimeout(() => set(false), 1600) }}>{ok ? <Check size={15} /> : <Copy size={15} />}{ok ? 'Copied' : label}</button>
}
export function Theme({ className = '' }: { className?: string }) {
  return <button type="button" aria-label="Switch light or dark" className={`grid size-10 place-items-center rounded-lg text-mute transition-colors hover:bg-soft hover:text-ink ${className}`} onClick={() => { const d = document.documentElement, t = d.dataset.theme === 'dark' ? 'light' : 'dark'; const set = () => { d.dataset.theme = t }; if (document.startViewTransition) document.startViewTransition(set); else set(); try { localStorage.setItem('theme', t) } catch {} }}><Moon size={19} className="dark:hidden" /><Sun size={19} className="hidden dark:block" /></button>
}
export function Countdown({ to, className = '' }: { to: string; className?: string }) {
  const [left, set] = useState<number | null>(null)
  useEffect(() => { const f = () => set(Math.max(0, +new Date(to) - Date.now())); f(); const t = setInterval(f, 1000); return () => clearInterval(t) }, [to])
  if (left === null) return <span className={className}>&nbsp;</span>
  const s = Math.floor(left / 1000), d = Math.floor(s / 86400), p = (n: number) => String(n).padStart(2, '0')
  return <span className={`num ${className}`}>{left ? `${d ? `${d}d ` : ''}${p(Math.floor(s / 3600) % 24)}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}` : 'ended'}</span>
}
export function StarInput({ value = 0 }: { value?: number }) {
  const [v, set] = useState(value)
  return <div className="flex gap-1" role="radiogroup" aria-label="Star rating">{[1, 2, 3, 4, 5].map((n) => <label key={n} className="cursor-pointer p-1 has-focus-visible:outline-3 has-focus-visible:outline-brand rounded"><input type="radio" name="rating" value={n} checked={v === n} onChange={() => set(n)} className="sr-only" aria-label={`${n} star${n > 1 ? 's' : ''}`} /><Star size={30} className={n <= v ? 'fill-star text-star' : 'text-line'} /></label>)}</div>
}

type Sug = { slug: string; name: string; category: string; price: number; palette: number; pattern: string }
export function SearchBox({ autoFocus }: { autoFocus?: boolean }) {
  const sp = useSearchParams(), router = useRouter()
  const [v, set] = useState(sp.get('q') ?? ''), [list, setList] = useState<Sug[]>([]), [open, setOpen] = useState(false), [at, setAt] = useState(-1), input = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (!open || v.trim().length < 2) { setList([]); return }
    const c = new AbortController(), t = setTimeout(() => fetch(`/api/suggest?q=${encodeURIComponent(v)}`, { signal: c.signal }).then((r) => r.json()).then((j) => { setList(j); setAt(-1) }).catch(() => {}), 160)
    return () => { c.abort(); clearTimeout(t) }
  }, [v, open])
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if ((e.key === 'k' && (e.ctrlKey || e.metaKey)) || (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement).tagName))) { e.preventDefault(); input.current?.focus() } }
    addEventListener('keydown', k); return () => removeEventListener('keydown', k)
  }, [])
  const go = (to: string) => { setOpen(false); input.current?.blur(); router.push(to) }
  return (
    <form role="search" className="relative w-full" onSubmit={(e) => { e.preventDefault(); go(at >= 0 && list[at] ? `/p/${list[at].slug}` : `/search?q=${encodeURIComponent(v.trim())}`) }}>
      <div className="flex h-11 items-center rounded-xl border border-transparent bg-soft transition focus-within:border-link focus-within:bg-card focus-within:ring-3 focus-within:ring-link/20">
        <Search size={20} className="ml-3.5 shrink-0 text-mute" />
        <input ref={input} autoFocus={autoFocus} value={v} onChange={(e) => { set(e.target.value); setOpen(true) }} onFocus={() => setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 160)} placeholder="Search billing, ERP, design tools…" aria-label="Search software" autoComplete="off" className="h-full w-full min-w-0 bg-transparent px-3 outline-none placeholder:text-mute"
          onKeyDown={(e) => { if (e.key === 'ArrowDown') { e.preventDefault(); setAt((a) => Math.min(a + 1, list.length - 1)) } if (e.key === 'ArrowUp') { e.preventDefault(); setAt((a) => Math.max(a - 1, -1)) } if (e.key === 'Escape') setOpen(false) }} />
        <button className="mr-1.5 h-8 rounded-lg px-3 text-sm font-semibold text-link hover:bg-line max-sm:hidden">Search</button>
      </div>
      {open && list.length > 0 && (
        <ul className="pop absolute inset-x-0 top-[calc(100%+8px)] z-50 overflow-hidden rounded-xl border border-line bg-card py-1 text-ink shadow-lift">
          {list.map((s, i) => <li key={s.slug}><button type="button" onMouseDown={(e) => { e.preventDefault(); go(`/p/${s.slug}`) }} className={`flex w-full items-center gap-4 px-4 py-2 text-left ${i === at ? 'bg-soft' : 'hover:bg-soft'}`}><Chip {...s} w={28} /><span className="min-w-0 flex-1"><span className="block truncate font-semibold">{s.name}</span><span className="block text-sm text-mute">{s.category}</span></span><span className="num font-semibold">{s.price ? inr(s.price) : 'Free'}</span></button></li>)}
        </ul>
      )}
    </form>
  )
}

/* Compare tray: up to four products, kept in the browser. */
type Cmp = { id: number; name: string; palette: number; pattern: string }
const readCmp = (): Cmp[] => { try { return JSON.parse(localStorage.getItem('compare') ?? '[]') } catch { return [] } }
const writeCmp = (l: Cmp[]) => { try { localStorage.setItem('compare', JSON.stringify(l)) } catch {} dispatchEvent(new Event('compare')) }
export function CompareBtn({ item, className = '' }: { item: Cmp; className?: string }) {
  const [on, set] = useState(false), toast = useToast()
  useEffect(() => { const f = () => set(readCmp().some((x) => x.id === item.id)); f(); addEventListener('compare', f); return () => removeEventListener('compare', f) }, [item.id])
  return <button type="button" aria-pressed={on} className={`inline-flex min-h-9 items-center gap-1.5 text-sm font-semibold ${on ? 'text-link' : 'text-mute hover:text-ink'} ${className}`} onClick={() => { const l = readCmp(); if (on) writeCmp(l.filter((x) => x.id !== item.id)); else if (l.length >= 4) toast('You can compare four at a time.', true); else writeCmp([...l, item]) }}><Scale size={16} />{on ? 'Comparing' : 'Compare'}</button>
}
export function CompareTray() {
  const [l, set] = useState<Cmp[]>([])
  useEffect(() => { const f = () => set(readCmp()); f(); addEventListener('compare', f); return () => removeEventListener('compare', f) }, [])
  if (!l.length) return null
  return (
    <div className="noprint pop fixed right-4 bottom-36 z-40 flex items-center gap-4 rounded-2xl border border-line bg-card py-3 pr-3 pl-5 shadow-lift md:bottom-6">
      <div className="flex gap-4">{l.map((x) => <button key={x.id} type="button" title={`Remove ${x.name}`} aria-label={`Remove ${x.name} from compare`} onClick={() => writeCmp(readCmp().filter((y) => y.id !== x.id))}><Chip {...x} w={30} /></button>)}</div>
      {l.length > 1 ? <Link href={`/compare?ids=${l.map((x) => x.id).join(',')}`} className="btn-deep btn-sm">Compare {l.length}</Link> : <span className="pr-2 text-sm text-mute">Pick one more</span>}
    </div>
  )
}
export function Remember({ id }: { id: number }) {
  useEffect(() => { try { const l: number[] = JSON.parse(document.cookie.match(/(?:^|; )as_seen=([^;]*)/)?.[1] ? decodeURIComponent(document.cookie.match(/(?:^|; )as_seen=([^;]*)/)![1]) : '[]'); document.cookie = `as_seen=${encodeURIComponent(JSON.stringify([id, ...l.filter((x) => x !== id)].slice(0, 12)))}; path=/; max-age=5184000; samesite=lax` } catch {} }, [id])
  return null
}
export function Reveal({ action, children }: { action: () => Promise<Result>; children: React.ReactNode }) {
  const [busy, go] = useAct(), [v, set] = useState('')
  return v ? <span className="inline-flex flex-wrap items-center gap-2"><code className="rounded-lg bg-soft px-2 py-1 text-sm break-all">{v}</code><CopyBtn text={v} /></span> : <button type="button" disabled={busy} className="btn-line btn-sm" onClick={() => go(action, (r) => r.data && set(String(r.data)))}>{children}</button>
}
export const PrintBtn = () => <button type="button" className="btn-brand noprint" onClick={() => window.print()}>Print or save PDF</button>
export type { Act }
