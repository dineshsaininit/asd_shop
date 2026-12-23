import { payoutPaid, payoutReject, revealAccount } from '@/actions/admin'
import { Reveal } from '@/components/client'
import { Note } from '@/components/Note'
import { Empty, Head, Status, Table } from '@/components/ui'
import { needAdmin } from '@/lib/auth'
import { q } from '@/lib/db'
import { dayTime, inr } from '@/lib/format'
export default async function Page() {
  await needAdmin()
  const rows = await q("select p.*,s.store_name from payouts p join sellers s on s.id=p.seller_id order by (p.status='requested') desc, p.id desc limit 200")
  return <><Head title="Payouts" sub="Send the money from your bank, then record the bank reference here." />{rows.length ? <Table head={['Store', 'Amount', 'Send to', 'Requested', 'Status', '']}>{rows.map((p) => <tr key={p.id}><td className="font-semibold">{p.store_name}</td><td className="num text-lg font-bold">{inr(p.amount)}</td><td>{p.destination}{p.status === 'requested' && <div className="mt-2"><Reveal action={revealAccount.bind(null, p.seller_id)}>Show full details</Reveal></div>}</td><td className="whitespace-nowrap">{dayTime(p.created_at)}</td><td><Status s={p.status} />{(p.reference || p.note) && <p className="text-sm text-mute">{p.reference ?? p.note}</p>}</td><td>{p.status === 'requested' && <div className="flex justify-end gap-2"><Note label="Mark as paid" title={`Paid ${inr(p.amount)} to ${p.store_name}?`} name="reference" hint="Bank reference (UTR)" className="btn-brand btn-sm" action={payoutPaid.bind(null, p.id)} go="Mark as paid" /><Note label="Reject" title="Reject this payout?" hint="Why? The money returns to the seller balance" action={payoutReject.bind(null, p.id)} /></div>}</td></tr>)}</Table> : <Empty title="No payouts yet" />}</>
}
