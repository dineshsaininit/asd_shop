import Link from 'next/link'
import { Chip } from '@/components/Chip'
export default function NF() {
  return <main className="hero grid min-h-screen place-items-center px-6 text-center"><div className="flex flex-col items-center"><Chip name="Page 404" maker="No signal" palette={0} pattern="orbit" w={170} /><h1 className="mt-14 text-4xl">This socket is empty</h1><p className="mt-2 text-white/75">The page moved, or the link is wrong.</p><Link href="/" className="btn-brand mt-6">Back to the shop</Link></div></main>
}
