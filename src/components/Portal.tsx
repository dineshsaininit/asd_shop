'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef } from 'react'
import { BadgePercent, Banknote, Boxes, ClipboardList, LayoutDashboard, LifeBuoy, Menu, MessageSquare, MessagesSquare, Package, RotateCcw, ScrollText, Settings, ShoppingBag, Star, Store, Users, Wallet } from 'lucide-react'
const I = { dash: LayoutDashboard, box: Package, bag: ShoppingBag, msg: MessageSquare, chat: MessagesSquare, wallet: Wallet, pct: BadgePercent, store: Store, users: Users, refund: RotateCcw, bank: Banknote, cats: Boxes, star: Star, help: LifeBuoy, gear: Settings, log: ScrollText, list: ClipboardList }
export type NavItem = { href: string; label: string; icon: keyof typeof I; n?: number }
export function Side({ items, color, brand, foot }: { items: NavItem[]; color: string; brand: React.ReactNode; foot: React.ReactNode }) {
  const path = usePathname(), root = items[0].href, ref = useRef<HTMLDetailsElement>(null)
  useEffect(() => { if (ref.current) ref.current.open = false }, [path])
  const nav = <nav className="space-y-1">{items.map((x) => { const on = x.href === root ? path === root : path.startsWith(x.href), Ic = I[x.icon]; return <Link key={x.href} href={x.href} aria-current={on ? 'page' : undefined} className={`flex min-h-11 items-center gap-3 rounded-xl px-3.5 font-medium transition ${on ? 'bg-brand text-[#0a1033]' : 'text-white/80 hover:bg-white/10 hover:text-white'}`}><Ic size={19} />{x.label}{x.n ? <span className={`num ml-auto rounded-md px-1.5 text-sm font-bold ${on ? 'bg-[#0a1033] text-white' : 'bg-brand text-[#0a1033]'}`}>{x.n}</span> : null}</Link> })}</nav>
  return <>
    <aside style={{ background: color }} className="sticky top-0 flex h-dvh w-64 shrink-0 flex-col overflow-y-auto p-4 text-white max-lg:hidden"><div className="px-2 pt-2 pb-7">{brand}</div>{nav}<div className="mt-auto pt-6">{foot}</div></aside>
    <details ref={ref} style={{ background: color }} className="sticky top-0 z-40 text-white lg:hidden"><summary className="flex list-none items-center justify-between p-4 [&::-webkit-details-marker]:hidden">{brand}<Menu aria-label="Menu" /></summary><div className="max-h-[75dvh] overflow-y-auto p-4 pt-0">{nav}<div className="pt-4">{foot}</div></div></details>
  </>
}
