import Link from 'next/link'
import { ICONS } from './icons'

/** The hero circuit board: an ASD processor wired to every category, with light running along the copper. */
const SPOTS: [number, number, string][] = [
  [92, 78, 'M250 236 H214 L160 182 V118'], [92, 280, 'M250 280 H146'], [92, 482, 'M250 324 H214 L160 378 V442'],
  [320, 62, 'M320 210 V104'], [548, 78, 'M390 236 H426 L480 182 V118'], [548, 280, 'M390 280 H494'], [548, 482, 'M390 324 H426 L480 378 V442'], [320, 498, 'M320 350 V456'],
]
export function Board({ cats }: { cats: { slug: string; name: string; icon: string }[] }) {
  const list = SPOTS.map((s, i) => ({ s, c: cats[i] })).filter((x) => x.c)
  return (
    <svg viewBox="0 0 640 560" className="board w-full" role="group" aria-label="Browse software by category">
      <defs>
        <radialGradient id="glow"><stop offset="0" stopColor="#22d67f" stopOpacity=".55" /><stop offset="1" stopColor="#22d67f" stopOpacity="0" /></radialGradient>
        <linearGradient id="lid" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#1f3a33" /><stop offset=".5" stopColor="#10231e" /><stop offset="1" stopColor="#0a1713" /></linearGradient>
        <pattern id="vias" width="32" height="32" patternUnits="userSpaceOnUse"><circle cx="16" cy="16" r="1.500" fill="#2f9a6c" opacity=".5" /></pattern>
      </defs>
      <rect x="6" y="14" width="628" height="540" rx="26" fill="#021a12" />
      <rect x="6" y="6" width="628" height="540" rx="26" fill="#07543a" stroke="#1b8a5f" strokeWidth="1.500" />
      <rect x="6" y="6" width="628" height="540" rx="26" fill="url(#vias)" />
      {[[30, 30], [610, 30], [30, 522], [610, 522]].map(([x, y]) => <g key={`${x}${y}`}><circle cx={x} cy={y} r="9" fill="#d9b25c" /><circle cx={x} cy={y} r="4.500" fill="#032217" /></g>)}
      <g fill="none" stroke="#14805a" strokeWidth="3"><path d="M196 24 V60 L222 86 V150 L268 196 M444 24 V60 L418 86 V150 L372 196 M196 530 V500 L222 474 V410 L268 364 M444 530 V500 L418 474 V410 L372 364 M24 180 H60 L84 204 H170 L196 230 M616 180 H580 L556 204 H470 L444 230 M24 380 H60 L84 356 H170 L196 330 M616 380 H580 L556 356 H470 L444 330" /></g>
      <circle cx="320" cy="280" r="210" fill="url(#glow)" className="breathe" />
      {list.map(({ s }, i) => <g key={i} fill="none" strokeLinecap="round"><path d={s[2]} stroke="#0f6d4b" strokeWidth="11" /><path d={s[2]} stroke="#39b984" strokeWidth="4" /><path d={s[2]} pathLength="100" className="pulse" style={{ animationDelay: `${-i * 0.55}s` }} stroke="#d8ffeb" strokeWidth="5" /></g>)}

      <g className="cpu">
        {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => <g key={i} fill="#e4bd66"><rect x="236" y={216 + i * 14.6} width="168" height="7" rx="1.500" /><rect x={256 + i * 14.6} y="196" width="7" height="168" rx="1.500" /></g>)}
        <rect x="246" y="212" width="148" height="148" rx="12" fill="#020d09" /><rect x="246" y="206" width="148" height="148" rx="12" fill="url(#lid)" stroke="#3c6a5c" /><rect x="260" y="220" width="120" height="120" rx="8" fill="#0d1f1a" stroke="#22d67f" strokeWidth="1.500" className="breathe" />
        <circle cx="270" cy="230" r="3.500" fill="#22d67f" />
        <text x="320" y="287" textAnchor="middle" fill="#fff" fontSize="44" fontWeight="800" style={{ fontStretch: '125%' }}>ASD</text><text x="320" y="311" textAnchor="middle" fill="#7ff0b8" fontSize="17" fontWeight="600">Shop</text>
      </g>

      {list.map(({ s: [x, y], c }) => {
        const I = ICONS[c.icon] ?? ICONS.box, words = c.name.split(' '), two = c.name.length > 13 && words.length > 1, cut = Math.ceil(words.length / 2)
        return (
          <Link key={c.slug} href={`/search?category=${c.slug}`} aria-label={c.name} className="mod">
            <g fill="#e4bd66">{[0, 1, 2, 3, 4].map((i) => <rect key={i} x={x - 46 + i * 20.5} y={y - 47} width="9" height="94" rx="1.500" />)}</g>
            <rect x={x - 60} y={y - 36} width="120" height="80" rx="10" fill="#02140e" /><rect x={x - 60} y={y - 41} width="120" height="80" rx="10" className="lid" stroke="#3c6a5c" />
            <I x={x - 13} y={y - 33} width={26} height={26} color="#22d67f" strokeWidth={1.8} />
            <text x={x} y={two ? y + 11 : y + 19} textAnchor="middle" fill="#fff" fontSize="16" fontWeight="650">{two ? words.slice(0, cut).join(' ') : c.name}{two && <tspan x={x} dy="17">{words.slice(cut).join(' ')}</tspan>}</text>
          </Link>
        )
      })}
    </svg>
  )
}
/** An empty socket, waiting for a seller's chip. */
export const Socket = ({ label }: { label: string }) => <div className="socket"><i /><span>{label}</span></div>
