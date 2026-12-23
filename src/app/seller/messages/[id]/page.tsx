import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { Chat, CHAT } from '@/components/Chat'
import { needSeller } from '@/lib/auth'
import { one } from '@/lib/db'
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id), u = await needSeller(), c = Number.isInteger(id) && id < 2 ** 31 ? await one(`${CHAT} where c.id=$1 and c.seller_id=$2 and (c.order_id is null or pr.advance_paid_at is not null)`, [id, u.sellerId]) : null
  if (!c) notFound()
  if (c.number) redirect(`/seller/orders/${c.number}`)
  return <div className="max-w-3xl"><Link href="/seller/messages" className="link mb-4 flex items-center gap-1.5"><ArrowLeft size={17} />All messages</Link><Chat c={c} me={u.id} side="seller" className="h-[min(720px,calc(100dvh-140px))] min-h-96" /></div>
}
