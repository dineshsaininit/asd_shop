import Link from 'next/link'
import { openTicket } from '@/actions/account'
import { Form, Submit } from '@/components/client'
import { Field, Status } from '@/components/ui'
import { needUser } from '@/lib/auth'
import { q } from '@/lib/db'
import { ago } from '@/lib/format'
export const metadata = { title: 'Support' }
export default async function Page() {
  const u = await needUser('/support'), rows = await q('select * from tickets where user_id=$1 order by updated_at desc', [u.id])
  return <div className="wrap max-w-5xl! pt-8"><h1 className="mb-6 text-3xl">Support</h1><div className="grid items-start gap-6 lg:grid-cols-2"><div className="card p-6"><h2 className="mb-4 text-xl">Ask for help</h2><Form action={openTicket} reset className="space-y-4"><Field label="What is it about?"><select name="topic" className="field"><option value="order">An order or payment</option><option value="licence">A licence or download</option><option value="refund">A refund</option><option value="selling">Selling on ASD Shop</option><option value="other">Something else</option></select></Field><Field label="Subject"><input name="subject" className="field" required minLength={4} /></Field><Field label="Message" hint="Include the order number if you have one"><textarea name="body" className="field" required minLength={10} /></Field><Submit>Send</Submit></Form></div>
    <div><h2 className="mb-4 text-xl">Your tickets</h2>{rows.length ? <ul className="card divide-y divide-line">{rows.map((t) => <li key={t.id}><Link href={`/support/${t.id}`} className="flex items-center justify-between gap-3 px-5 py-4 hover:bg-soft"><span><b>{t.subject}</b><span className="block text-sm text-mute">#{t.id}, {ago(t.updated_at)}</span></span><Status s={t.status} /></Link></li>)}</ul> : <p className="text-mute">No tickets yet.</p>}</div></div></div>
}
