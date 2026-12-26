import { Check, Download, FileArchive } from 'lucide-react'

const Step = ({ i, title, text, children }: { i: number; title: string; text: string; children: React.ReactNode }) => (
  <li className="rise flex flex-col p-5 sm:p-6" style={{ '--i': i + 2 } as React.CSSProperties}>
    <h2 className="text-lg">{title}</h2><p className="mt-1 text-[15px] text-mute">{text}</p>
    <div aria-hidden className="mt-5 flex flex-1 flex-col justify-center gap-3 rounded-xl bg-soft p-4 text-[15px] lg:min-h-64">{children}</div>
  </li>
)
const Row = ({ children, className = '' }: { children: React.ReactNode; className?: string }) => <div className={`flex items-center justify-between gap-3 rounded-lg border border-line bg-card px-3.5 py-2.5 ${className}`}>{children}</div>
/** One example order, shown as the three moments that matter: ask, follow, unlock. */
export function Flow({ pct }: { pct: number }) {
  const price = 5000, now = Math.round((price * pct) / 100), rs = (n: number) => `₹${n.toLocaleString('en-IN')}`
  return (
    <ol aria-label="How it works" className="card grid divide-line overflow-hidden max-lg:divide-y lg:grid-cols-3 lg:divide-x">
      <Step i={0} title="Describe what you need" text={`Write it in your own words and pay ${pct}% to start.`}>
        <p className="ml-auto max-w-[94%] rounded-xl rounded-br-sm bg-ink px-3.5 py-2.5 text-bg">Billing for my medical shop. GST bills, stock count, and a warning before medicines expire.</p>
        <Row><span className="text-mute">Advance</span><span className="num flex items-center gap-2 font-semibold">{rs(now)}<span className="pill bg-oksoft text-ok"><Check size={13} strokeWidth={3} />Paid</span></span></Row>
      </Step>
      <Step i={1} title="Follow the work" text="The maker accepts, gives a date and answers in the order chat.">
        <div className="rounded-lg border border-line bg-card p-3.5">{[['Accepted by the maker', 1], ['First version delivered', 1], ['Your changes made', 0]].map(([t, on], k) => <div key={t} className="flex items-center gap-3 py-1.5"><span className={`grid size-5 shrink-0 place-items-center rounded-full ${on ? 'bg-brand text-onbrand' : 'border-2 border-brand'}`}>{on ? <Check size={12} strokeWidth={3.5} /> : null}</span><span className={k === 2 ? 'font-semibold' : ''}>{t}</span></div>)}</div>
        <p className="max-w-[90%] rounded-xl rounded-bl-sm border border-line bg-card px-3.5 py-2.5">I added your logo to the bill. Please check the preview.</p>
      </Step>
      <Step i={2} title="Check it, then pay the rest" text="Your files open as soon as the balance is paid.">
        <div className="rounded-lg border border-line bg-card p-3.5"><div className="flex justify-between"><b>Sales this week</b><span className="num font-semibold">₹41,250</span></div><div className="mt-3 flex h-20 items-end gap-1.5">{[42, 58, 49, 74, 63, 86, 100].map((h, k) => <span key={k} className={`grow flex-1 rounded-t-[3px] ${k === 6 ? 'bg-brand' : 'bg-brand/35'}`} style={{ height: `${h}%`, animationDelay: `${0.4 + k * 0.05}s` }} />)}</div></div>
        <Row><span className="flex min-w-0 items-center gap-2.5"><FileArchive size={18} className="shrink-0 text-link" /><b className="truncate">medical-billing.zip</b></span><Download size={18} className="shrink-0 text-link" /></Row>
        <Row><span className="text-mute">Balance</span><span className="num flex items-center gap-2 font-semibold">{rs(price - now)}<span className="pill bg-oksoft text-ok"><Check size={13} strokeWidth={3} />Paid</span></span></Row>
      </Step>
    </ol>
  )
}
