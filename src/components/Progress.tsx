'use client'
import { usePathname, useSearchParams } from 'next/navigation'
import { useEffect, useState } from 'react'
/** The thin bar at the top while the next page loads. */
export function Progress() {
  const at = `${usePathname()}?${useSearchParams()}`, [on, set] = useState(false)
  useEffect(() => set(false), [at])
  useEffect(() => {
    const f = (e: MouseEvent) => {
      const a = (e.target as Element).closest?.('a')
      if (!a || e.metaKey || e.ctrlKey || e.button || a.target || a.origin !== location.origin || a.pathname.startsWith('/api') || a.pathname + a.search === location.pathname + location.search) return
      set(true)
    }
    addEventListener('click', f, true); return () => removeEventListener('click', f, true)
  }, [])
  useEffect(() => { if (!on) return; const t = setTimeout(() => set(false), 8000); return () => clearTimeout(t) }, [on])
  return on ? <div aria-hidden className="progress" /> : null
}
