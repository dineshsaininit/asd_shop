import { notFound } from 'next/navigation'
import { Thread } from '@/components/Thread'
import { needUser } from '@/lib/auth'
import { one } from '@/lib/db'
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const u = await needUser('/support'), id = Number((await params).id), t = Number.isInteger(id) && id < 2 ** 31 && await one('select * from tickets where id=$1 and user_id=$2', [id, u.id])
  if (!t) notFound()
  return <div className="wrap pt-8"><Thread t={t} me={u.id} /></div>
}
