import Link from 'next/link'
export default function NF() {
  return <main className="grid min-h-screen place-items-center px-6 text-center"><div><p className="num text-lg font-semibold text-link">404</p><h1 className="mt-2 text-4xl">We can&apos;t find that page</h1><p className="mt-2 text-mute">It may have moved, or the link is wrong.</p><Link href="/" className="btn-brand mt-6">Back to the shop</Link></div></main>
}
