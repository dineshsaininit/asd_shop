import { closeTicket, replyTicket } from '@/actions/account'
import type { Row } from '@/lib/db'
import { q } from '@/lib/db'
import { dayTime } from '@/lib/format'
import { ActBtn, Form, Submit } from './client'
import { Status } from './ui'
export async function Thread({ t, me }: { t: Row; me: number }) {
  const ms = await q('select m.*, u.name, u.role from ticket_messages m join users u on u.id=m.user_id where ticket_id=$1 order by m.id', [t.id])
  return <div className="max-w-3xl"><div className="mb-5 flex flex-wrap items-center justify-between gap-3"><div><h1 className="text-2xl">{t.subject}</h1><p className="text-mute">Ticket #{t.id}</p></div><div className="flex items-center gap-3"><Status s={t.status} />{t.status !== 'closed' && <ActBtn action={closeTicket.bind(null, t.id)}>Close ticket</ActBtn>}</div></div>
    <div className="space-y-3">{ms.map((m) => <div key={m.id} className={`max-w-[85%] rounded-2xl p-4 ${m.user_id === me ? 'ml-auto bg-deep text-white dark:bg-deep2' : 'border border-line bg-card'}`}><p className="whitespace-pre-line">{m.body}</p><p className="mt-1 text-sm opacity-70">{m.user_id === t.user_id ? m.name : 'ASD Shop support'}, {dayTime(m.created_at)}</p></div>)}</div>
    <Form action={replyTicket.bind(null, t.id)} reset className="mt-5 space-y-3"><textarea name="body" className="field" placeholder="Write a reply" aria-label="Reply" required /><Submit>Send reply</Submit></Form></div>
}
