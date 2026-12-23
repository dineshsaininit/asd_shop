import { askPayout } from '@/actions/seller'
import { CloseOnDone, Pop, Submit } from '@/components/client'
import { PayoutAccount } from '@/components/PayoutAccount'
import { Empty, Field, Head, Stat, Status, Table } from '@/components/ui'
import { needSeller } from '@/lib/auth'
import { balance } from '@/lib/commerce'
import { one, q } from '@/lib/db'
import { day, inr } from '@/lib/format'
import { settings } from '@/lib/settings'
const K: Record<string, string> = { sale: 'Sale', refund: 'Refund', payout: 'Payout', payout_reversal: 'Payout returned' }
export default async function Page() {
  const u = await needSeller(), [b, acc, pays, led, cfg] = await Promise.all([balance(u.sellerId), one('select * from payout_accounts where seller_id=$1', [u.sellerId]), q('select * from payouts where seller_id=$1 order by id desc limit 50', [u.sellerId]), q('select l.*, i.title, o.number from ledger l left join order_items i on i.id=l.order_item_id left join orders o on o.id=i.order_id where l.seller_id=$1 order by l.id desc limit 40', [u.sellerId]), settings()])
  return <><Head title="Money" sub={`Earnings unlock ${cfg.refundDays} days after each sale, once the refund window closes.`}>{b.available >= cfg.minPayout && acc && <Pop label="Withdraw" title="Withdraw money" className="btn-brand"><CloseOnDone action={askPayout} className="space-y-4"><Field label="Amount ₹" hint={`Up to ${inr(b.available)}, sent to ${acc.method === 'upi' ? acc.upi : `${acc.bank} ••${acc.last4}`}`}><input name="amount" className="field text-xl" inputMode="decimal" defaultValue={b.available / 100} required /></Field><Submit className="btn-brand w-full">Request payout</Submit></CloseOnDone></Pop>}</Head>
    <div className="grid gap-4 sm:grid-cols-3"><Stat label="Ready to withdraw" value={inr(b.available)} note={b.available < cfg.minPayout ? `Withdraw from ${inr(cfg.minPayout)}` : undefined} /><Stat label="Unlocking soon" value={inr(b.pending)} /><Stat label="Earned so far" value={inr(b.earned)} note={`${inr(b.paid)} withdrawn`} /></div>
    <section className="card mt-6 max-w-3xl p-6"><h2 className="text-xl">Where we send your money</h2>{acc ? <p className="mt-1 mb-4">{acc.holder}, {acc.method === 'upi' ? acc.upi : `${acc.bank}, account ending ${acc.last4}, ${acc.ifsc}`}</p> : <p className="mt-1 mb-4 text-mute">Add an account in your own or your company&apos;s name. Account numbers are stored encrypted.</p>}{acc ? <details><summary className="link">Change account</summary><div className="mt-4"><PayoutAccount m={acc.method} holder={acc.holder} /></div></details> : <PayoutAccount m="bank" holder="" />}</section>
    <h2 className="mt-8 mb-3 text-xl">Payouts</h2>{pays.length ? <Table head={['Requested', 'Amount', 'To', 'Reference', 'Status']}>{pays.map((p) => <tr key={p.id}><td>{day(p.created_at)}</td><td className="num font-semibold">{inr(p.amount)}</td><td>{p.destination}</td><td>{p.reference ?? p.note ?? ''}</td><td><Status s={p.status} /></td></tr>)}</Table> : <Empty title="No payouts yet" />}
    <h2 className="mt-8 mb-3 text-xl">Statement</h2><Table head={['Date', 'What', 'Amount', 'Unlocks']}>{led.map((l) => <tr key={l.id}><td>{day(l.created_at)}</td><td>{K[l.kind]}{l.title && <span className="block text-sm text-mute">{l.title}, {l.number}</span>}</td><td className={`num font-semibold ${l.amount < 0 ? '' : 'text-ok'}`}>{l.amount > 0 && '+'}{inr(l.amount)}</td><td>{new Date(l.available_at) > new Date() ? day(l.available_at) : 'Unlocked'}</td></tr>)}</Table></>
}
