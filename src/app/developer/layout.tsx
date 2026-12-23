import Link from 'next/link'
import { logout } from '@/actions/account'
import { ActBtn, Theme } from '@/components/client'
import { Side } from '@/components/Portal'
import { Logo } from '@/components/ui'
import { needAdmin } from '@/lib/auth'
import { one } from '@/lib/db'
export const metadata = { title: 'Developer portal', robots: 'noindex' }
export default async function L({ children }: { children: React.ReactNode }) {
  await needAdmin()
  const n = (await one("select (select count(*) from sellers where status='pending') s,(select count(*) from products where status='pending') p,(select count(*) from order_items where status in ('refund_requested','refunding')) r,(select count(*) from payouts where status='requested') o,(select count(*) from tickets where status='open') t"))!
  return <div className="flex min-h-dvh max-lg:flex-col"><Side color="#17131a" brand={<Logo sub="Developer portal" />} items={[{ href: '/developer', label: 'Overview', icon: 'dash' }, { href: '/developer/sellers', label: 'Sellers', icon: 'store', n: n.s }, { href: '/developer/products', label: 'Products', icon: 'box', n: n.p }, { href: '/developer/orders', label: 'Orders', icon: 'bag' }, { href: '/developer/refunds', label: 'Refunds', icon: 'refund', n: n.r }, { href: '/developer/payouts', label: 'Payouts', icon: 'bank', n: n.o }, { href: '/developer/users', label: 'Users', icon: 'users' }, { href: '/developer/tickets', label: 'Support', icon: 'help', n: n.t }, { href: '/developer/reviews', label: 'Reviews', icon: 'star' }, { href: '/developer/coupons', label: 'Coupons', icon: 'pct' }, { href: '/developer/categories', label: 'Categories', icon: 'cats' }, { href: '/developer/settings', label: 'Settings', icon: 'gear' }, { href: '/developer/audit', label: 'Activity log', icon: 'log' }]}
    foot={<div className="flex items-center justify-between text-[15px] text-white/80"><div><Link href="/" className="block py-1 hover:text-white">Back to shop</Link><ActBtn action={logout} className="block py-1 hover:text-white">Sign out</ActBtn></div><Theme /></div>} /><main className="min-w-0 flex-1 p-4 sm:p-8">{children}</main></div>
}
