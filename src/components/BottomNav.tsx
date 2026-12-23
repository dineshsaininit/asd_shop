'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { House, LayoutGrid, Library, MessageSquare, User } from 'lucide-react'
const ITEMS = [[House, 'Home', '/'], [LayoutGrid, 'Browse', '/search'], [Library, 'Library', '/library'], [MessageSquare, 'Chats', '/messages'], [User, 'You', '/account']] as const
export function BottomNav() {
  const path = usePathname()
  return (
    <nav aria-label="Main" className="noprint fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-line bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      {ITEMS.map(([I, l, h]) => { const on = h === '/' ? path === '/' : path.startsWith(h); return <Link key={h} href={h} aria-current={on ? 'page' : undefined} className={`flex h-[60px] flex-col items-center justify-center text-[13px] font-semibold ${on ? 'text-ink' : 'text-mute'}`}><span className={`grid h-7 w-12 place-items-center rounded-full transition-colors ${on ? 'bg-brand text-[#0a1033]' : ''}`}><I size={20} /></span>{l}</Link> })}
    </nav>
  )
}
