/** Every product gets a drawn, 3D software box. Sellers choose the palette and pattern; no stock images needed. */
export const PALETTES = [
  { n: 'Marigold', bg: '#ffb31a', a: '#e0530f', b: '#fff3d0', ink: '#2b0d02' }, { n: 'Cobalt', bg: '#1743c9', a: '#7fd0ff', b: '#0b226e', ink: '#ffffff' },
  { n: 'Leaf', bg: '#0b7446', a: '#c4ec62', b: '#064429', ink: '#ffffff' }, { n: 'Rani', bg: '#d81e6b', a: '#ffc53d', b: '#8c0b45', ink: '#ffffff' },
  { n: 'Ink', bg: '#17181f', a: '#ff6a3d', b: '#3b3e4c', ink: '#ffffff' }, { n: 'Sky', bg: '#a9dcf5', a: '#0c5fa8', b: '#ffffff', ink: '#062b4e' },
  { n: 'Brick', bg: '#b9331c', a: '#ffd3a1', b: '#6f1709', ink: '#ffffff' }, { n: 'Mint', bg: '#bdeed3', a: '#0b7a5b', b: '#ffffff', ink: '#05362a' },
  { n: 'Jamun', bg: '#4b1d7c', a: '#ff8fb8', b: '#2a0b4c', ink: '#ffffff' }, { n: 'Paper', bg: '#f3ede2', a: '#c62f1d', b: '#d5c8b0', ink: '#241a10' },
  { n: 'Teal', bg: '#05646b', a: '#ffd166', b: '#023c41', ink: '#ffffff' }, { n: 'Lime', bg: '#d3ea35', a: '#263d00', b: '#f8ffd0', ink: '#1a2900' },
]
const N = [0, 1, 2, 3, 4, 5, 6, 7]
export const ART: Record<string, (a: string, b: string) => React.ReactNode> = {
  grid: (a, b) => N.slice(0, 5).flatMap((x) => N.slice(0, 4).map((y) => <rect key={`${x}${y}`} x={8 + x * 17.4} y={8 + y * 17.4} width="14.6" height="14.6" rx="2" fill={(x * 3 + y * 5) % 7 < 2 ? a : b} />)),
  waves: (a, b) => N.slice(0, 6).map((i) => <path key={i} d={`M-5 ${14 + i * 12} q14 -15 28 0 t28 0 t28 0 t28 0`} fill="none" stroke={i % 2 ? a : b} strokeWidth="5.5" />),
  orbit: (a, b) => <><circle cx="50" cy="44" r="34" fill="none" stroke={b} strokeWidth="5" /><circle cx="50" cy="44" r="20" fill="none" stroke={b} strokeWidth="5" /><circle cx="50" cy="44" r="9" fill={a} /><circle cx="80" cy="28" r="7" fill={a} /><circle cx="33" cy="55" r="5" fill={a} /></>,
  bars: (a, b) => [30, 48, 38, 62, 54, 76].map((h, i) => <rect key={i} x={9 + i * 14.2} y={84 - h} width="10.6" height={h} fill={i === 5 ? a : b} />),
  peaks: (a, b) => <><path d="M0 84 L28 28 L52 84Z" fill={b} /><path d="M34 84 L66 14 L104 84Z" fill={a} /><circle cx="22" cy="18" r="7" fill={a} /></>,
  tiles: (a, b) => N.slice(0, 4).flatMap((x) => N.slice(0, 3).map((y) => <path key={`${x}${y}`} transform={`translate(${4 + x * 23} ${6 + y * 26}) rotate(${((x + y * 2) % 4) * 90} 11.5 11.5)`} d="M0 0 H23 A23 23 0 0 1 0 23Z" fill={(x + y) % 3 ? b : a} />)),
  rays: (a, b) => <>{N.concat(N.map((n) => n + 8)).map((i) => <path key={i} d="M50 88 L45 -30 L55 -30Z" transform={`rotate(${-90 + i * 12} 50 88)`} fill={b} />)}<circle cx="50" cy="88" r="25" fill={a} /></>,
  dots: (a, b) => N.slice(0, 6).flatMap((x) => N.slice(0, 5).map((y) => <circle key={`${x}${y}`} cx={12 + x * 15.2} cy={12 + y * 16} r={2 + ((x + y) % 5) * 1.25} fill={x === y ? a : b} />)),
  stairs: (a, b) => N.slice(0, 5).map((i) => <rect key={i} x={6 + i * 17.6} y={70 - i * 14} width="17.6" height={16 + i * 14} fill={i === 4 ? a : b} opacity={i === 4 ? 1 : 0.55 + i * 0.12} />),
  rings: (a, b) => <>{[44, 34, 24, 14].map((r, i) => <circle key={r} cx="100" cy="8" r={r * 1.75} fill={i % 2 ? a : b} />)}</>,
}
export const PATTERNS = Object.keys(ART)

export function Cover({ name, maker, palette, pattern, w }: { name: string; maker?: string; palette: number; pattern: string; w: string }) {
  const p = PALETTES[palette % PALETTES.length], long = Math.max(...name.split(/\s+/).map((x) => x.length), 4)
  return (
    <>
      <svg viewBox="0 0 100 88" preserveAspectRatio="xMidYMin slice" className="absolute inset-x-0 top-0 h-[62%] w-full" aria-hidden>{(ART[pattern] ?? ART.grid)(p.a, p.b)}</svg>
      <div className="name" style={{ fontSize: `calc(${w} * ${Math.min(0.165, 1.42 / long).toFixed(3)})` }}>{name}</div>
      <div className="maker">{maker ?? ' '}</div>
    </>
  )
}
export function Box({ name, maker, palette, pattern, w = 150, ry, className = '' }: { name: string; maker?: string; palette: number; pattern: string; w?: number | string; ry?: number; className?: string }) {
  const p = PALETTES[palette % PALETTES.length], size = typeof w === 'number' ? `${w}px` : w
  return (
    <div className={`box3d ${className}`} style={{ '--w': size, ...(ry !== undefined && { '--ry': `${ry}deg` }) } as React.CSSProperties} aria-hidden>
      <div className="in">
        <div className="side" style={{ background: p.bg, color: p.ink }}><span>{name}</span></div>
        <div className="front" style={{ background: p.bg, color: p.ink }}><Cover {...{ name, maker, palette, pattern }} w="var(--w)" /></div>
      </div>
    </div>
  )
}
