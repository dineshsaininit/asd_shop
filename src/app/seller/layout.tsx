import Link from 'next/link'
import { logout } from '@/actions/account'
import { ActBtn, Theme } from '@/components/client'
import { Side } from '@/components/Portal'
import { Logo } from '@/components/ui'
import { needSeller } from '@/lib/auth'
import { one } from '@/lib/db'
export const metadata = { title: 'Seller portal', robots: 'noindex' }
export default async function L({ children }: { children: React.ReactNode }) {
  const u = await needSeller()
  const n = await one(`select (select count(*) from questions x join products p on p.id=x.product_id where p.seller_id=$1 and x.answer is null) q, (select count(*) from licenses l join products p on p.id=l.product_id where p.seller_id=$1 and l.status='awaiting_key') k, (select count(*) from projects where seller_id=$1 and stage='new') j, (select count(*) from chats c left join projects pr on pr.order_id=c.order_id where c.seller_id=$1 and (c.order_id is null or pr.advance_paid_at is not null) and exists (select 1 from messages m where m.chat_id=c.id and m.user_id=c.user_id and m.created_at>c.seller_seen)) m, (select status_note from sellers where id=$1) note`, [u.sellerId])
  const msg = { pending: 'Your store is being reviewed. Add products now, and they can go live as soon as you are approved.', rejected: `Your store needs changes: ${n!.note ?? ''} Fix them in Store settings and save.`, suspended: `Your store is suspended: ${n!.note ?? ''}` }[u.sellerStatus]
  return <div className="flex min-h-dvh max-lg:flex-col"><Side color="#17226a" brand={<Logo sub="Seller portal" />} items={[{ href: '/seller', label: 'Dashboard', icon: 'dash' }, { href: '/seller/products', label: 'Products', icon: 'box' }, { href: '/seller/orders', label: 'Orders', icon: 'bag', n: n!.k + n!.j }, { href: '/seller/messages', label: 'Messages', icon: 'chat', n: n!.m }, { href: '/seller/feedback', label: 'Feedback', icon: 'msg', n: n!.q }, { href: '/seller/coupons', label: 'Coupons', icon: 'pct' }, { href: '/seller/payouts', label: 'Money', icon: 'wallet' }, { href: '/seller/store', label: 'Store settings', icon: 'store' }]}
    foot={<div className="flex items-center justify-between text-[15px] text-white/80"><div><Link href="/" className="block py-1 hover:text-white">Back to shop</Link><Link href="/notifications" className="block py-1 hover:text-white">Notifications{u.unread ? ` (${u.unread})` : ''}</Link><ActBtn action={logout} className="block py-1 hover:text-white">Sign out</ActBtn></div><Theme /></div>} />
    <main className="min-w-0 flex-1 p-4 sm:p-8">{msg && <div className={`mb-6 rounded-xl px-5 py-3.5 font-medium ${u.sellerStatus === 'pending' ? 'bg-warnsoft text-warn' : 'bg-badsoft text-bad'}`}>{msg}</div>}{children}</main></div>
}
