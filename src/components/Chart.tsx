'use client'
import { useState } from 'react'
import { inr, inrShort, num } from '@/lib/format'

/** Single-series daily columns with hover, keyboard access and a table view. */
export function Columns({ data, title, money, small }: { data: { day: string; v: number }[]; title: string; money?: boolean; small?: boolean }) {
  const [at, set] = useState<number | null>(null), [table, setTable] = useState(false)
  const W = small ? 480 : 900, H = 220, L = 56, B = 26, T = 12, f = money ? inr : num, raw = Math.max(...data.map((d) => d.v), money ? 100000 : 4)
  const mag = 10 ** Math.floor(Math.log10(raw / 4)), step = ([1, 2, 2.5, 5, 10].find((m) => m * mag * 4 >= raw) ?? 10) * mag, top = step * 4
  const slot = (W - L) / data.length, bw = Math.min(24, slot * 0.68), y = (v: number) => T + (H - B - T) * (1 - v / top), total = data.reduce((a, d) => a + d.v, 0)
  const lbl = (s: string) => new Date(s).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' }), hot = at === null ? null : data[at]
  return (
    <section className="card p-5">
      <div className="mb-3 flex items-start justify-between gap-4">
        <div><h2 className="text-lg">{title}</h2><p className="num text-mute" aria-live="polite">{hot ? <><b className="text-ink">{f(hot.v)}</b> on {lbl(hot.day)}</> : <><b className="text-ink">{f(total)}</b> in the last {data.length} days</>}</p></div>
        <button type="button" className="btn-line btn-sm" onClick={() => setTable(!table)}>{table ? 'Show chart' : 'Show table'}</button>
      </div>
      {table ? <div className="max-h-56 overflow-auto"><table className="tbl"><tbody>{[...data].reverse().map((d) => <tr key={d.day}><td>{lbl(d.day)}</td><td className="num text-right">{f(d.v)}</td></tr>)}</tbody></table></div> : (
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full overflow-visible" role="img" aria-label={`${title}: ${f(total)} in ${data.length} days`} onMouseLeave={() => set(null)}>
          {[0, 1, 2, 3, 4].map((i) => <g key={i}><line x1={L} x2={W} y1={y(step * i)} y2={y(step * i)} stroke="var(--line)" /><text x={L - 8} y={y(step * i) + 4} textAnchor="end" fontSize="13" fill="var(--mute)">{money ? inrShort(step * i) : num(step * i)}</text></g>)}
          {data.map((d, i) => { const x = L + slot * i + (slot - bw) / 2, h = Math.max(0, H - B - y(d.v)), r = Math.min(4, h); return <g key={d.day} onMouseEnter={() => set(i)}>
            <rect x={L + slot * i} y={T} width={slot} height={H - B - T} fill={at === i ? 'var(--soft)' : 'transparent'} />
            {h > 0 && <path d={`M${x} ${H - B} v${-(h - r)} q0 ${-r} ${r} ${-r} h${bw - 2 * r} q${r} 0 ${r} ${r} v${h - r}z`} fill="var(--brand)" opacity={at === null || at === i ? 1 : 0.5} />}
            {i % 7 === 0 && <text x={x + bw / 2} y={H - 6} textAnchor="middle" fontSize="13" fill="var(--mute)">{lbl(d.day)}</text>}
          </g> })}
        </svg>
      )}
    </section>
  )
}
