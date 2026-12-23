import Link from 'next/link'
import { readNotifications } from '@/actions/account'
import { ActBtn } from '@/components/client'
import { Empty } from '@/components/ui'
import { needUser } from '@/lib/auth'
import { q } from '@/lib/db'
import { ago } from '@/lib/format'
export const metadata = { title: 'Notifications' }
export default async function Page() {
  const u = await needUser('/notifications'), rows = await q('select * from notifications where user_id=$1 order by id desc limit 80', [u.id])
  return <div className="wrap max-w-3xl! pt-8"><div className="mb-6 flex items-center justify-between"><h1 className="text-3xl">Notifications</h1>{u.unread > 0 && <ActBtn action={readNotifications}>Mark all read</ActBtn>}</div>{rows.length ? <ul className="card divide-y divide-line overflow-hidden">{rows.map((n) => <li key={n.id}><Link href={n.href || '#'} className="flex gap-4 px-5 py-4 hover:bg-soft"><span className={`mt-2 size-2.5 shrink-0 rounded-full ${n.read ? 'bg-line' : 'bg-brand'}`} /><span className="flex-1"><b>{n.title}</b><span className="block text-mute">{n.body}</span></span><span className="text-sm whitespace-nowrap text-mute">{ago(n.created_at)}</span></Link></li>)}</ul> : <Empty title="You're all caught up" />}</div>
}
