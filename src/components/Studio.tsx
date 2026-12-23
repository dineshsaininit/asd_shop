'use client'
import { useEffect, useRef, useState } from 'react'
import { Check, Code2, LockKeyhole, LockKeyholeOpen, MessageSquareText, MonitorCheck } from 'lucide-react'

const ASK = 'Billing for my medical shop. GST bills, stock count, and a warning before medicines expire.'
const CODE: [number, [string, string][]][] = [
  [0, [['k', 'export function '], ['f', 'MedicalBilling'], ['p', '() {']]], [1, [['k', 'const '], ['v', 'stock'], ['p', ' = '], ['f', 'useStock'], ['p', '({ warnDays: '], ['s', '30'], ['p', ' })']]],
  [1, [['k', 'const '], ['v', 'bill'], ['p', ' = '], ['f', 'useBill'], ['p', '({ gst: '], ['s', 'true'], ['p', ' })']]], [0, []], [1, [['k', 'return '], ['p', '<'], ['f', 'Shop'], ['p', ' name='], ['s', '"City Medical"'], ['p', '>']]],
  [2, [['p', '<'], ['f', 'Counter'], ['p', ' bill={'], ['v', 'bill'], ['p', '} />']]], [2, [['p', '<'], ['f', 'Expiring'], ['p', ' items={'], ['v', 'stock.soon'], ['p', '} />']]],
  [2, [['p', '<'], ['f', 'SalesReport'], ['p', ' every='], ['s', '"day"'], ['p', ' />']]], [1, [['p', '</'], ['f', 'Shop'], ['p', '>']]], [0, [['p', '}']]],
]
const TINT: Record<string, string> = { k: '#c3a6ff', f: '#7fd4ff', v: '#ffd37a', s: '#ffb494', p: '#cbd3f2' }
const TABS = [['Describe', MessageSquareText], ['Build', Code2], ['Unlock', MonitorCheck]] as const
const HOLD = [5200, 5400, 5600]
/** The hero: one order playing out in an editor window. The description is typed, the code is written, the app opens. */
export function Studio() {
  const [at, set] = useState(0), [auto, setAuto] = useState(true), box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { set(2); setAuto(false) }
  }, [])
  useEffect(() => { if (!auto) return; const t = setTimeout(() => set((a) => (a + 1) % 3), HOLD[at]); return () => clearTimeout(t) }, [at, auto])
  const move = (e: React.PointerEvent) => { if (e.pointerType !== 'mouse' || !box.current) return; const r = box.current.getBoundingClientRect(); box.current.style.setProperty('--ry', `${((e.clientX - r.left) / r.width - 0.5) * 9}deg`); box.current.style.setProperty('--rx', `${((e.clientY - r.top) / r.height - 0.5) * -7}deg`) }
  return (
    <div ref={box} className="studio rise" style={{ '--i': 2 } as React.CSSProperties} onPointerMove={move} onPointerLeave={() => { box.current?.style.setProperty('--ry', '0deg'); box.current?.style.setProperty('--rx', '0deg') }}>
      <div className="studio-in">
        <div className="flex items-center gap-1 border-b border-white/10 bg-[#121a40] pr-3 pl-4" role="tablist" aria-label="How an order works"><span className="mr-3 flex gap-1.5 max-sm:hidden">{['#ff6b5f', '#ffc23d', '#2bd670'].map((c) => <i key={c} className="size-3 rounded-full" style={{ background: c }} />)}</span>
          {TABS.map(([t, I], i) => <button key={t} type="button" role="tab" aria-selected={at === i} onClick={() => { set(i); setAuto(false) }} className={`relative flex min-h-12 items-center gap-2 px-3 text-[15px] font-semibold transition-colors sm:px-4 ${at === i ? 'text-white' : 'text-white/60 hover:text-white'}`}><I size={16} />{t}{at === i && <span className="tabbar" style={{ animationDuration: auto ? `${HOLD[i]}ms` : '1ms' }} />}</button>)}</div>
        <div className="relative h-[330px] sm:h-[400px]" role="tabpanel">
          {at === 0 && <div key="a" className="scene flex flex-col justify-end gap-4 p-5 sm:p-7">
            <div className="bubble w-fit max-w-[85%] rounded-2xl rounded-bl-md bg-[#1d2a66] px-4 py-3"><b className="text-[#ffb494]">Maker</b><br />Hi! What should it do?</div>
            <div className="bubble ml-auto w-fit max-w-[88%] rounded-2xl rounded-br-md bg-brand px-4 py-3 text-lg leading-snug font-medium text-[#0a1033]" style={{ animationDelay: '.45s' }}>{ASK.split(' ').map((w, i) => <span key={i} className="word" style={{ animationDelay: `${0.8 + i * 0.13}s` }}>{w} </span>)}</div>
            <div className="bubble num flex items-center justify-between gap-4 rounded-2xl border border-white/12 bg-white/5 px-4 py-3" style={{ animationDelay: '3.3s' }}><span>Advance to start<b className="block text-xl">₹500</b></span><span className="flex items-center gap-2 rounded-lg bg-[#1d2a66] px-3 py-2 font-semibold text-[#ffb494]"><Check size={17} strokeWidth={3} />Paid</span></div></div>}
          {at === 1 && <div key="b" className="scene overflow-hidden p-5 font-mono text-[12.5px] leading-[2.05] sm:p-7 sm:text-[15px]" aria-label="Code being written">{CODE.map(([tab, l], i) => <div key={i} className="flex gap-4 whitespace-pre"><span className="w-4 shrink-0 text-right text-white/30 select-none">{i + 1}</span><span className="type" style={{ paddingLeft: `${tab * 1.4}em`, animationDelay: `${0.15 + i * 0.4}s` }}>{l.map(([k, t], j) => <span key={j} style={{ color: TINT[k] }}>{t}</span>)}</span></div>)}</div>}
          {at === 2 && <div key="c" className="scene bg-[#f3f5ff] p-4 text-[#0a1033] sm:p-6">
            <div className="flex items-center justify-between"><b className="text-lg">City Medical</b><span className="rounded-md bg-[#d5f3e2] px-2 py-0.5 text-sm font-semibold text-[#0b7446]">GST on</span></div>
            <div className="mt-4 grid grid-cols-3 gap-2.5 sm:gap-3">{[['Bills today', '86'], ['Sales', '₹41,250'], ['Expiring', '7']].map(([k, v], i) => <div key={k} className="bubble rounded-xl bg-white p-3" style={{ animationDelay: `${0.15 + i * 0.12}s` }}><span className="block text-[13px] text-[#525a80]">{k}</span><b className="num text-lg sm:text-2xl">{v}</b></div>)}</div>
            <div className="mt-3 grid grid-cols-[1.4fr_1fr] gap-3"><div className="bubble flex h-36 items-end gap-2 rounded-xl bg-white p-4 sm:h-44" style={{ animationDelay: '.5s' }}>{[38, 55, 47, 72, 60, 84, 100].map((h, i) => <span key={i} className="grow flex-1 rounded-t-md" style={{ height: `${h}%`, background: i === 6 ? '#ff8b5e' : '#2b45c9', animationDelay: `${0.7 + i * 0.08}s` }} />)}</div>
              <div className="bubble rounded-xl bg-white p-3 text-sm sm:p-4 sm:text-[15px]" style={{ animationDelay: '.65s' }}>{['Paracetamol', 'Cough syrup', 'Vitamin C', 'Bandage'].map((x, i) => <div key={x} className="flex items-center justify-between border-b border-[#e6eafb] py-1.5 last:border-0"><span className="truncate">{x}</span><i className="size-2 shrink-0 rounded-full" style={{ background: i === 1 ? '#f5a50b' : '#2bd670' }} /></div>)}</div></div>
            <div className="veil"><span className="grid size-16 place-items-center rounded-full bg-white shadow-xl"><LockKeyhole size={28} className="lk1" /><LockKeyholeOpen size={28} className="lk2" /></span><b className="mt-3 rounded-lg bg-white px-3 py-1.5 shadow-lg">Balance paid. It is yours.</b></div></div>}
        </div>
      </div>
    </div>
  )
}
/** An empty window waiting for a seller's product. */
export const Slot = ({ label }: { label: string }) => <div className="slot"><i /><i /><i /><span>{label}</span></div>
