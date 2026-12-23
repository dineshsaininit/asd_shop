import Link from 'next/link'
import { FileText } from 'lucide-react'
import { q, type Row } from '@/lib/db'
import { ago, bytes, dayTime } from '@/lib/format'
import { Chip } from './Chip'
import { Composer, Live, Log } from './ChatBox'
import { Empty } from './ui'

const text = (s: string) => s.split(/(https?:\/\/[^\s<>"]+)/g).map((x, i) => (i % 2 ? <a key={i} href={x} target="_blank" rel="noopener noreferrer nofollow" className="break-all underline">{x}</a> : x))
/** One conversation. `side` is whose screen this is. */
export async function Chat({ c, me, side, className = '' }: { c: Row; me: number; side: 'buyer' | 'seller' | 'admin'; className?: string }) {
  if (side !== 'admin') {
    const col = side === 'buyer' ? 'user_seen' : 'seller_seen', href = c.number ? `${side === 'seller' ? '/seller' : ''}/orders/${c.number}` : `${side === 'seller' ? '/seller' : ''}/messages/${c.id}`
    await Promise.all([q(`update chats c set ${col}=now() where id=$1 and exists (select 1 from messages m where m.chat_id=c.id and m.created_at>c.${col})`, [c.id]), q('update notifications set read=true where user_id=$1 and href=$2 and not read', [me, href])])
  }
  const ms = (await q('select m.id,m.body,m.user_id,m.created_at,u.name,f.id fid,f.name fname,f.mime,f.size from messages m join users u on u.id=m.user_id left join files f on f.id=m.file_id where chat_id=$1 order by m.id desc limit 300', [c.id])).reverse()
  return <section aria-label="Chat" className={`card flex flex-col overflow-hidden ${className}`}><Live />
    <header className="flex items-center gap-3 border-b border-line px-5 py-3.5"><span className="relative grid size-10 place-items-center rounded-full bg-deep font-bold text-white">{(side === 'seller' ? c.buyer : c.store_name)[0]}</span><div className="min-w-0"><h2 className="truncate text-lg">{side === 'seller' ? c.buyer : side === 'buyer' ? c.store_name : `${c.buyer} and ${c.store_name}`}</h2><p className="truncate text-sm text-mute">{c.product}</p></div></header>
    <Log n={ms.length}>{ms.length ? ms.map((m) => { const mine = m.user_id === me, who = m.user_id === c.user_id ? c.buyer : m.user_id === c.seller_user ? c.store_name : 'ASD Shop'; return <div key={m.id} className={`bubble w-fit max-w-[86%] rounded-2xl px-4 py-2.5 ${mine ? 'ml-auto rounded-br-md bg-deep text-white dark:bg-deep2' : 'rounded-bl-md bg-soft'}`}>
      {m.body && <p className="break-words whitespace-pre-line">{text(m.body)}</p>}
      {m.fid && (m.mime.startsWith('image/')
        /* eslint-disable-next-line @next/next/no-img-element */
        ? <a href={`/api/file/${m.fid}`} target="_blank" rel="noreferrer"><img src={`/api/file/${m.fid}`} alt={m.fname} loading="lazy" className="my-1 max-h-60 rounded-lg" /></a>
        : <a href={`/api/file/${m.fid}`} className="my-1 flex items-center gap-2.5 rounded-lg bg-card px-3 py-2.5 text-ink"><FileText size={20} className="shrink-0 text-link" /><span className="min-w-0"><span className="block truncate font-semibold">{m.fname}</span><span className="block text-sm text-mute">{bytes(m.size)}</span></span></a>)}
      <p className="mt-0.5 text-[13px] opacity-70">{mine ? '' : `${who}, `}{dayTime(m.created_at)}</p></div> })
      : <p className="grid h-full place-items-center px-6 text-center text-mute">{side === 'seller' ? 'Say hello and ask anything you need to know before you start.' : 'Ask anything. Share files, screenshots or links here.'}</p>}</Log>
    <Composer chatId={c.id} /></section>
}
export const CHAT = `select c.*, s.user_id seller_user, s.store_name, s.slug seller_slug, b.name buyer, p.name product, p.slug, p.palette, p.pattern, o.number, pr.advance_paid_at
  from chats c join sellers s on s.id=c.seller_id join users b on b.id=c.user_id join products p on p.id=c.product_id left join orders o on o.id=c.order_id left join projects pr on pr.order_id=c.order_id`

export async function Inbox({ side, id }: { side: 'buyer' | 'seller'; id: number }) {
  const mine = side === 'buyer' ? 'c.user_id' : 'c.seller_id', seen = side === 'buyer' ? 'user_seen' : 'seller_seen'
  const rows = await q(`select x.*, m.body, m.created_at at, (m.user_id<>${side === 'buyer' ? 'x.user_id' : 'x.seller_user'} and m.created_at>x.${seen}) unread from (${CHAT} where ${mine}=$1 and (c.order_id is null or pr.advance_paid_at is not null)) x
    left join lateral (select body,created_at,user_id from messages where chat_id=x.id order by id desc limit 1) m on true where m.created_at is not null or x.order_id is not null order by coalesce(m.created_at,x.last_at) desc limit 200`, [id])
  const base = side === 'seller' ? '/seller' : ''
  if (!rows.length) return <Empty title="No messages yet">{side === 'buyer' ? <><p>Open any product and choose “Chat with the maker” to ask a question before you order.</p><Link href="/search" className="btn-brand mt-5">Browse software</Link></> : <p>Questions from shoppers and chats about your orders show up here.</p>}</Empty>
  return <ul className="card divide-y divide-line overflow-hidden">{rows.map((c) => <li key={c.id}><Link href={c.number ? `${base}/orders/${c.number}` : `${base}/messages/${c.id}`} className="pull flex items-center gap-5 p-4 pl-5 transition hover:bg-soft"><Chip name={c.product} palette={c.palette} pattern={c.pattern} w={48} /><span className="min-w-0 flex-1"><span className="flex items-baseline gap-x-2 max-sm:flex-col"><b className="max-w-full truncate">{side === 'buyer' ? c.store_name : c.buyer}</b><span className="max-w-full truncate text-sm text-mute">{c.product}{c.number ? `, order ${c.number}` : ''}</span></span><span className={`block truncate ${c.unread ? 'font-semibold' : 'text-mute'}`}>{c.body || (c.at ? 'Sent a file' : 'No messages yet')}</span></span><span className="shrink-0 text-right text-sm text-mute">{c.at && ago(c.at)}{c.unread && <span className="mt-1 ml-auto block size-2.5 rounded-full bg-link" aria-label="Unread" />}</span></Link></li>)}</ul>
}
