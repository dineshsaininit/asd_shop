import { getUser } from '@/lib/auth'
import { one } from '@/lib/db'
/** Chat attachments: the two people in the chat. Delivered files: the maker, and the buyer once the balance is paid. */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await getUser()
  if (!u) return new Response('Please sign in.', { status: 401 })
  const f = await one(`select f.name, f.mime, f.data from files f where f.id=$1 and f.kind in ('chat','build') and ($3 or f.user_id=$2
    or exists (select 1 from messages m join chats c on c.id=m.chat_id join sellers s on s.id=c.seller_id where m.file_id=f.id and $2 in (c.user_id, s.user_id))
    or exists (select 1 from deliveries d join projects pr on pr.order_id=d.order_id join orders o on o.id=d.order_id where d.file_id=f.id and o.user_id=$2 and pr.stage='done' and o.status<>'refunded'))`, [(await params).id, u.id, u.role === 'admin'])
  if (!f) return new Response('You do not have access to this file.', { status: 403 })
  const inline = f.mime.startsWith('image/')
  return new Response(new Uint8Array(f.data), { headers: { 'content-type': f.mime, 'x-content-type-options': 'nosniff', 'content-disposition': `${inline ? 'inline' : 'attachment'}; filename="${f.name.replaceAll('"', '')}"`, 'cache-control': 'private, no-store' } })
}
