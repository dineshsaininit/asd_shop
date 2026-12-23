import Link from 'next/link'
import { Card, Empty } from '@/components/ui'
import { needUser } from '@/lib/auth'
import { wishCards } from '@/lib/catalog'
export const metadata = { title: 'Wishlist' }
export default async function Page() {
  const u = await needUser('/wishlist'), rows = await wishCards(u.id)
  return <div className="wrap pt-8"><h1 className="mb-6 text-3xl">Wishlist</h1>{rows.length ? <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">{rows.map((p) => <Card key={p.id} p={p} wished />)}</div> : <Empty title="Nothing saved yet"><p>Tap the heart on anything you like.</p><Link href="/search" className="btn-brand mt-5">Browse software</Link></Empty>}</div>
}
