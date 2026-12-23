import { Inbox } from '@/components/Chat'
import { needUser } from '@/lib/auth'
export const metadata = { title: 'Messages' }
export default async function Page() {
  const u = await needUser('/messages')
  return <div className="wrap max-w-4xl! pt-8"><h1 className="mb-6 text-3xl">Messages</h1><Inbox side="buyer" id={u.id} /></div>
}
