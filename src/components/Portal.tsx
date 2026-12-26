'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef } from 'react'
import { BadgePercent, Banknote, Boxes, ClipboardList, LayoutDashboard, LifeBuoy, Menu, MessageSquare, MessagesSquare, Package, RotateCcw, ScrollText, Settings, ShoppingBag, Star, Store, Users, Wallet } from 'lucide-react'
const I = { dash: LayoutDashboard, box: Package, bag: ShoppingBag, msg: MessageSquare, chat: MessagesSquare, wallet: Wallet, pct: BadgePercent, store: Store, users: Users, refund: RotateCcw, bank: Banknote, cats: Boxes, star: Star, help: LifeBuoy, gear: Settings, log: ScrollText, list: ClipboardList }
export type NavItem = { href: string; label: string; icon: keyof typeof I; n?: number }
export function Side({ items, brand, foot }: { items: NavItem[]; brand: React.ReactNode; foot: React.ReactNode }) {
  const path = usePathname(), root = items[0].href, ref = useRef<HTMLDetailsElement>(null)
  useEffect(() => { if (ref.current) ref.current.open = false }, [path])
  const nav = <nav className="space-y-1">{items.map((x) => { const on = x.href === root ? path === root : path.startsWith(x.href), Ic = I[x.icon]; return <Link key={x.href} href={x.href} aria-current={on ? 'page' : undefined} className={`flex min-h-11 items-center gap-3 rounded-lg px-3 text-[15px] transition-colors ${on ? 'bg-soft font-semibold text-ink' : 'font-medium text-mute hover:bg-soft hover:text-ink'}`}><Ic size={18} className={on ? 'text-link' : ''} />{x.label}{x.n ? <span className={`num ml-auto rounded-md px-1.5 text-sm font-bold bg-brand text-onbrand`}>{x.n}</span> : null}</Link> })}</nav>
  return <>
    <aside className="sticky top-0 flex h-dvh w-60 shrink-0 flex-col overflow-y-auto border-r border-line bg-card p-3 max-lg:hidden"><div className="px-2 pt-3 pb-6">{brand}</div>{nav}<div className="mt-auto border-t border-line px-3 pt-4">{foot}</div></aside>
    <details ref={ref} className="sticky top-0 z-40 border-b border-line bg-card lg:hidden"><summary className="flex list-none items-center justify-between p-4 [&::-webkit-details-marker]:hidden">{brand}<Menu aria-label="Menu" /></summary><div className="max-h-[75dvh] overflow-y-auto p-4 pt-0">{nav}<div className="pt-4">{foot}</div></div></details>
  </>
}
