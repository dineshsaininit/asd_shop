import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { Chat, CHAT } from '@/components/Chat'
import { needUser } from '@/lib/auth'
import { one } from '@/lib/db'
export const metadata = { title: 'Chat' }
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id), u = await needUser('/messages'), c = Number.isInteger(id) && id < 2 ** 31 ? await one(`${CHAT} where c.id=$1 and c.user_id=$2`, [id, u.id]) : null
  if (!c) notFound()
  if (c.number) redirect(`/orders/${c.number}`)
  return <div className="wrap max-w-3xl! pt-6"><div className="mb-4 flex items-center justify-between gap-3"><Link href="/messages" className="link flex items-center gap-1.5"><ArrowLeft size={17} />All messages</Link><Link href={`/p/${c.slug}`} className="btn-line btn-sm">View product</Link></div><Chat c={c} me={u.id} side="buyer" className="h-[min(680px,calc(100dvh-270px))] min-h-96" /></div>
}
