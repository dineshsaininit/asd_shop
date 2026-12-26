import Link from 'next/link'
import { Suspense } from 'react'
import { Bell, Heart, MessageSquare, ShoppingCart, Store } from 'lucide-react'
import { logout } from '@/actions/account'
import { ActBtn, CompareTray, SearchBox, Theme } from '@/components/client'
import { BottomNav } from '@/components/BottomNav'
import { Logo } from '@/components/ui'
import { cartOwner, getUser } from '@/lib/auth'
import { one } from '@/lib/db'
import { categories, settings } from '@/lib/settings'

export default async function Shop({ children }: { children: React.ReactNode }) {
  const [u, cfg, cats, owner] = await Promise.all([getUser(), settings(), categories(), cartOwner()])
  const n = owner ? (await one('select coalesce(sum(qty),0) n from cart_items where owner=$1', [owner]))!.n : 0
  const ic = 'relative grid size-10 place-items-center rounded-lg md:size-11 text-mute transition-colors hover:bg-soft hover:text-ink', dot = 'num absolute top-0.5 right-0 grid h-5 min-w-5 place-items-center rounded-full bg-brand px-1 text-[12px] font-bold text-onbrand'
  const seller = u?.sellerStatus && u.sellerStatus !== 'unpaid'
  const menu = 'flex min-h-10 items-center rounded-lg px-3 hover:bg-soft'
  return (
    <>
      {cfg.announcement && <div className="noprint bg-ink px-4 py-2 text-center text-sm font-medium text-bg">{cfg.announcement}</div>}
      <header className="noprint sticky top-0 z-40 border-b border-line bg-card">
        <div className="wrap flex flex-wrap items-center gap-x-3 gap-y-1.5 md:gap-x-6 py-2.5 md:py-3">
          <Link href="/" aria-label="ASD Shop home"><Logo /></Link>
          <div className="order-last w-full md:order-none md:w-auto md:flex-1"><Suspense fallback={<div className="h-11 rounded-xl bg-soft" />}><SearchBox /></Suspense></div>
          <div className="ml-auto flex items-center gap-0.5">
            <Theme className="max-[389px]:hidden" />
            {u && <Link href="/notifications" aria-label={`Notifications, ${u.unread} unread`} className={ic}><Bell size={20} />{u.unread > 0 && <span className={dot}>{u.unread}</span>}</Link>}
            {u && <Link href="/messages" aria-label="Messages" className={`${ic} max-sm:hidden`}><MessageSquare size={20} /></Link>}
            <Link href="/wishlist" aria-label="Wishlist" className={`${ic} max-sm:hidden`}><Heart size={20} /></Link>
            <Link href="/cart" aria-label={`Cart, ${n} items`} className={ic}><ShoppingCart size={21} />{n > 0 && <span className={dot}>{n}</span>}</Link>
            {u ? (
              <details className="group relative ml-1">
                <summary aria-label="Account menu" className="grid size-10 list-none place-items-center rounded-full bg-ink text-[15px] font-semibold text-bg [&::-webkit-details-marker]:hidden">{u.name[0].toUpperCase()}</summary>
                <div className="pop absolute right-0 z-50 mt-3 w-60 rounded-xl border border-line bg-card p-2 text-ink shadow-lift">
                  <p className="px-3 pt-1 pb-2 leading-tight font-semibold">{u.name}<span className="block truncate text-sm font-normal text-mute">{u.email}</span></p>
                  <Link className={menu} href="/library">My library</Link><Link className={menu} href="/orders">Orders</Link><Link className={menu} href="/messages">Messages</Link><Link className={menu} href="/account">Profile and security</Link><Link className={menu} href="/support">Support</Link>
                  <hr className="my-1 border-line" />
                  <Link className={menu} href={seller ? '/seller' : '/sell'}>{seller ? 'Seller portal' : 'Open a store'}</Link>
                  {u.role === 'admin' && <Link className={menu} href="/developer">Developer portal</Link>}
                  <ActBtn action={logout} className={`${menu} w-full text-bad`}>Sign out</ActBtn>
                </div>
              </details>
            ) : <Link href="/login" className="btn-brand btn-sm ml-2">Sign in</Link>}
          </div>
        </div>
        <nav aria-label="Categories" className="border-t border-line max-md:hidden"><div className="wrap flex items-center gap-0.5 overflow-x-auto py-1 text-sm [scrollbar-width:none]">
          <Link href="/search?deals=1" className="-ml-2.5 rounded-lg px-2.5 py-1.5 font-semibold whitespace-nowrap text-ink hover:bg-soft">Deals</Link>
          {cats.map((c) => <Link key={c.id} href={`/search?category=${c.slug}`} className="rounded-lg px-2.5 py-1.5 whitespace-nowrap text-mute transition-colors hover:bg-soft hover:text-ink">{c.name}</Link>)}
          <Link href={seller ? '/seller' : '/sell'} className="ml-auto -mr-2.5 flex shrink-0 items-center gap-2 rounded-lg px-2.5 py-1.5 font-semibold whitespace-nowrap hover:bg-soft"><Store size={16} />{seller ? 'Seller portal' : 'Sell software'}</Link>
        </div></nav>
      </header>
      <main className="min-h-[60vh] pb-16">{children}</main>
      <footer className="noprint mt-4 border-t border-line bg-card pb-32 text-[15px] text-mute md:pb-8">
        <div className="wrap grid grid-cols-2 gap-8 py-10 sm:gap-10 sm:py-12 lg:grid-cols-4">
          <div className="max-sm:col-span-2"><Logo /><p className="mt-4 max-w-xs">Software built around what you need, by independent makers.</p></div>
          {([['Shop', [['All software', '/search'], ['Deals', '/search?deals=1'], ['New arrivals', '/search?sort=new'], ['My library', '/library']]], ['Sell', [['Open a store', '/sell'], ['Seller portal', '/seller'], ['Licence API', '/help/licence-api']]], ['Help', [['Support', '/support'], ['Refund policy', '/help/refunds'], ['Terms', '/help/terms'], ['Privacy', '/help/privacy']]]] as [string, string[][]][]).map(([t, l]) => <div key={t}><h2 className="mb-3 text-[15px] text-ink">{t}</h2><ul className="space-y-1.5">{l.map(([a, h]) => <li key={h}><Link href={h} className="hover:text-ink hover:underline">{a}</Link></li>)}</ul></div>)}
        </div>
        <div className="wrap border-t border-line pt-6 text-sm">© {new Date().getFullYear()} ASD Shop. Payments are processed by Razorpay.</div>
      </footer>
      <BottomNav />
      <CompareTray />
    </>
  )
}
