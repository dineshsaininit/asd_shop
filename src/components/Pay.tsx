'use client'
import { useRouter } from 'next/navigation'
import { useRef, useState } from 'react'
import { Loader2, Lock } from 'lucide-react'
import type { Result } from '@/lib/act'
import { confirmDemo, confirmRazorpay } from '@/actions/shop'
import { inr } from '@/lib/format'
import { useAct, useToast } from './client'

type Start = { number: string | null; name: string; email: string; phone: string; pay: { mode: 'razorpay' | 'demo' | 'free'; paymentId: number; amount: number; key?: string; rzpOrderId?: string } }
type Rzp = new (o: object) => { open: () => void; on: (e: string, f: (r: { error: { description: string } }) => void) => void }
const load = () => new Promise<Rzp>((ok, bad) => {
  const w = window as unknown as { Razorpay?: Rzp }
  if (w.Razorpay) return ok(w.Razorpay)
  const s = document.createElement('script')
  s.src = 'https://checkout.razorpay.com/v1/checkout.js'
  s.onload = () => (w.Razorpay ? ok(w.Razorpay) : bad()); s.onerror = bad
  document.head.append(s)
})
/** Wraps a form (or a bare button) that starts a payment, then runs Razorpay Checkout or the practice screen. */
export function PayForm({ start, label, children, what, className }: { start: (fd: FormData) => Promise<Result>; label: string; children?: React.ReactNode; what: string; className?: string }) {
  const [busy, go] = useAct(), [demo, setDemo] = useState<Start | null>(null), [open, setOpen] = useState(false), router = useRouter(), toast = useToast(), dlg = useRef<HTMLDialogElement>(null)
  const later = (d: Start) => { setOpen(false); if (d.number) router.push(`/orders/${d.number}`) }
  async function begin(d: Start) {
    if (d.pay.mode === 'free') return router.push(d.number ? `/orders/${d.number}?new=1` : '/seller?welcome=1')
    if (d.pay.mode === 'demo') { setDemo(d); dlg.current?.showModal(); return }
    setOpen(true)
    try {
      const R = await load()
      const r = new R({
        key: d.pay.key, order_id: d.pay.rzpOrderId, amount: d.pay.amount, currency: 'INR', name: 'ASD Shop', description: what,
        prefill: { name: d.name, email: d.email, contact: d.phone.replace(/\D/g, '').replace(/^(?:91|0)?(\d{10})$/, '+91$1') }, theme: { color: '#053b2a' },
        handler: (x: never) => go(() => confirmRazorpay(x), (res) => { if (res.error) later(d) }),
        modal: { ondismiss: () => { toast('Payment not completed. You can try again any time.', true); later(d) } },
      })
      r.on('payment.failed', (x) => toast(x.error.description || 'The payment failed. Try another method.', true))
      r.open()
    } catch { toast('Razorpay did not load. Turn off any ad blocker and try again.', true); later(d) }
  }
  return (
    <>
      <form className={className} onSubmit={(e) => { e.preventDefault(); const fd = new FormData(e.currentTarget); go(() => start(fd), (r) => { if (r.data) void begin(r.data as Start) }) }}>
        <fieldset disabled={busy || open} className="contents">{children}
          <button className="btn-brand min-h-13 w-full text-lg">{busy || open ? <Loader2 size={20} className="animate-spin" /> : <Lock size={18} />}{label}</button>
        </fieldset>
      </form>
      <dialog ref={dlg} aria-label="Practice payment" onCancel={() => demo && later(demo)} className="m-auto w-[min(420px,calc(100vw-2rem))] rounded-2xl border border-line bg-card p-0 text-ink shadow-lift backdrop:bg-[#03140e]/70">
        {demo && <div>
          <div className="bg-warnsoft px-6 py-3 font-semibold text-warn">Practice mode: no real money moves</div>
          <div className="p-6">
            <p className="text-mute">{what}</p><p className="num mt-1 text-4xl font-bold">{inr(demo.pay.amount)}</p>
            <p className="mt-4 text-[15px] text-mute">Razorpay opens here once your keys are added. Until then, use this button to try the full flow.</p>
            <button type="button" disabled={busy} className="btn-brand mt-6 w-full" onClick={() => go(() => confirmDemo(demo.pay.paymentId))}>{busy && <Loader2 size={18} className="animate-spin" />}Complete practice payment</button>
            <button type="button" className="btn-line mt-3 w-full" onClick={() => { dlg.current?.close(); later(demo) }}>Not now</button>
          </div></div>}
      </dialog>
    </>
  )
}
