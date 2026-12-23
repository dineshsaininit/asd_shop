/** Every product is drawn as a microchip. Sellers choose the finish and the die pattern; no stock images needed. */
export const PALETTES = [
  { n: 'Emerald', bg: '#0b8a55', a: '#b6ffd9', b: '#056038', ink: '#ffffff' }, { n: 'Graphite', bg: '#1d2726', a: '#2ee58f', b: '#3b4c49', ink: '#ffffff' },
  { n: 'Mint', bg: '#b9f0d3', a: '#067a49', b: '#ffffff', ink: '#04301f' }, { n: 'Cyan', bg: '#0a7f97', a: '#a5f3ff', b: '#065668', ink: '#ffffff' },
  { n: 'Volt', bg: '#c9f23c', a: '#1e4a0a', b: '#f3ffc9', ink: '#152d05' }, { n: 'Navy', bg: '#14346b', a: '#6fd0ff', b: '#0b204a', ink: '#ffffff' },
  { n: 'Copper', bg: '#b4571f', a: '#ffe0b8', b: '#7b360d', ink: '#ffffff' }, { n: 'Silver', bg: '#dbe4e1', a: '#0b7a4b', b: '#ffffff', ink: '#13302a' },
  { n: 'Forest', bg: '#0b3d2a', a: '#ffd25e', b: '#1a6a4a', ink: '#ffffff' }, { n: 'Coral', bg: '#e4573d', a: '#fff0c9', b: '#a5321c', ink: '#ffffff' },
  { n: 'Teal', bg: '#0c6b62', a: '#7dfbe0', b: '#064a44', ink: '#ffffff' }, { n: 'Violet', bg: '#4c3aa8', a: '#c6f5ff', b: '#32247a', ink: '#ffffff' },
]
const N = [0, 1, 2, 3, 4, 5, 6, 7]
/** Die patterns, drawn on a 100 × 60 field: a = highlight, b = base. */
export const ART: Record<string, (a: string, b: string) => React.ReactNode> = {
  circuit: (a, b) => <g fill="none" stroke={b} strokeWidth="3.4" strokeLinecap="round"><path d="M0 12 H26 L38 24 H62 L74 12 H100 M0 48 H22 L36 34 H64 L78 48 H100 M50 0 V60 M14 0 V12 M86 60 V48" /><g fill={a} stroke="none"><rect x="39" y="19" width="22" height="22" rx="3" /><circle cx="14" cy="12" r="4.500" /><circle cx="86" cy="48" r="4.500" /><circle cx="86" cy="12" r="3" /><circle cx="14" cy="48" r="3" /></g></g>,
  matrix: (a, b) => N.flatMap((x) => N.slice(0, 5).map((y) => <rect key={`${x}${y}`} x={3 + x * 12} y={2 + y * 11.4} width="9.6" height="9" rx="1.6" fill={(x * 3 + y * 5) % 7 < 2 ? a : b} />)),
  wave: (a, b) => N.slice(0, 5).map((i) => <path key={i} d={`M-4 ${8 + i * 11.5} q13 -14 26 0 t26 0 t26 0 t26 0 t26 0`} fill="none" stroke={i === 2 ? a : b} strokeWidth="4.2" />),
  orbit: (a, b) => <><g fill="none" stroke={b} strokeWidth="3.2">{[0, 60, 120].map((r) => <ellipse key={r} cx="50" cy="30" rx="44" ry="13" transform={`rotate(${r} 50 30)`} />)}</g><circle cx="50" cy="30" r="8" fill={a} /><circle cx="93" cy="30" r="4" fill={a} /><circle cx="29" cy="-6" r="4" fill={a} /></>,
  bars: (a, b) => [16, 28, 22, 38, 31, 47, 42, 56].map((h, i) => <rect key={i} x={3 + i * 12} y={60 - h} width="9" height={h} rx="1.5" fill={i === 7 ? a : b} />),
  signal: (a, b) => <><path d="M0 34 H100 M0 17 H100 M0 51 H100" stroke={b} strokeWidth="1.6" /><path d="M0 34 H22 L30 34 L37 8 L47 56 L56 20 L62 34 H100" fill="none" stroke={a} strokeWidth="4.6" strokeLinejoin="round" /></>,
  radar: (a, b) => <><g fill="none" stroke={b} strokeWidth="3.4">{[14, 27, 40, 53].map((r) => <circle key={r} cx="50" cy="58" r={r} />)}</g><path d="M50 58 L88 21 A53 53 0 0 0 50 5Z" fill={a} opacity=".35" /><circle cx="50" cy="58" r="6" fill={a} /><circle cx="68" cy="26" r="4" fill={a} /></>,
  data: (a, b) => N.concat(8, 9).flatMap((x) => N.slice(0, 5).map((y) => <circle key={`${x}${y}`} cx={5 + x * 10} cy={6 + y * 12} r={1.6 + ((x * 2 + y * 3) % 5) * 0.75} fill={(x + y * 2) % 6 === 0 ? a : b} />)),
  code: (a, b) => <>{[[0, 34, 1], [8, 52, 0], [8, 26, 0], [16, 44, 1], [8, 38, 0]].map(([x, w, h], i) => <rect key={i} x={6 + x} y={3 + i * 11.6} width={w} height="6.4" rx="3.2" fill={h ? a : b} />)}<path d="M78 14 L92 30 L78 46" fill="none" stroke={a} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" /></>,
  layers: (a, b) => [2, 1, 0].map((i) => <path key={i} d={`M50 ${2 + i * 13} L92 ${17 + i * 13} L50 ${32 + i * 13} L8 ${17 + i * 13}Z`} fill={i ? b : a} stroke={i ? a : 'none'} strokeOpacity=".4" strokeWidth="1" />),
  network: (a, b) => <><path d="M12 14 L50 30 L88 10 M12 48 L50 30 L88 50 M12 14 V48 M88 10 V50" stroke={b} strokeWidth="3.2" fill="none" />{[[12, 14, 5], [88, 10, 4], [12, 48, 4], [88, 50, 5.5], [50, 30, 9]].map(([x, y, r]) => <circle key={`${x}${y}`} cx={x} cy={y} r={r} fill={a} />)}</>,
}
export const PATTERNS = Object.keys(ART)

export function Chip({ name, maker, palette, pattern, w = 150, flat, className = '' }: { name: string; maker?: string; palette: number; pattern: string; w?: number | string; flat?: boolean; className?: string }) {
  const p = PALETTES[palette % PALETTES.length], long = Math.max(...name.split(/\s+/).map((x) => x.length), 5), size = typeof w === 'number' ? `${w}px` : w
  return (
    <div className={`chip ${flat ? 'chip-flat' : ''} ${className}`} style={{ '--w': size, '--c': p.bg, '--e': `color-mix(in oklab, ${p.bg} 55%, #020a07)`, color: p.ink } as React.CSSProperties} aria-hidden>
      <div className="in">
        <i className="pins-x" /><i className="pins-y" />
        <i className="slab" style={{ '--z': 0 } as React.CSSProperties} /><i className="slab" style={{ '--z': 1 } as React.CSSProperties} /><i className="slab" style={{ '--z': 2 } as React.CSSProperties} />
        <div className="top">
          <i className="notch" />
          <svg viewBox="0 0 100 60" preserveAspectRatio="xMidYMid meet" className="die">{(ART[pattern] ?? ART.circuit)(p.a, p.b)}</svg>
          <div className="name" style={{ fontSize: `calc(var(--w) * ${Math.min(0.128, 1.02 / long).toFixed(3)})` }}>{name}</div>
          <div className="maker">{maker ?? ''}</div>
        </div>
      </div>
    </div>
  )
}
