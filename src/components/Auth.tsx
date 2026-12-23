import { Chip } from './Chip'
export function AuthShell({ title, sub, children }: { title: string; sub?: React.ReactNode; children: React.ReactNode }) {
  return <div className="wrap pt-8 sm:pt-12"><div className="card mx-auto grid max-w-5xl overflow-hidden shadow-lift lg:grid-cols-2"><div className="p-7 sm:p-12"><h1 className="text-4xl">{title}</h1>{sub && <p className="mt-2 text-mute">{sub}</p>}<div className="mt-7">{children}</div></div>
    <div className="hero flex flex-col justify-end px-10 pb-14 max-lg:hidden"><div className="flex items-end justify-center gap-10 px-4">{([['Ledger Lite', 2, 'bars', 92], ['Pixel Press', 3, 'tiles', 126], ['Night Watch', 1, 'orbit', 84]] as const).map(([n, p, t, w], i) => <div key={n} className="drop" style={{ '--i': i } as React.CSSProperties}><Chip name={n} palette={p} pattern={t} w={w} /></div>)}</div><div className="plank" /></div></div></div>
}
