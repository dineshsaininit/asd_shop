import { notFound } from 'next/navigation'
import { Thread } from '@/components/Thread'
import { needAdmin } from '@/lib/auth'
import { one } from '@/lib/db'
export default async function Page({ params }: { params: Promise<{ id: string }> }) { const u = await needAdmin(), id = Number((await params).id), t = Number.isInteger(id) && id < 2 ** 31 && await one('select * from tickets where id=$1', [id]); if (!t) notFound(); return <Thread t={t} me={u.id} /> }
