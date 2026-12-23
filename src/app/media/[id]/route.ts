import { one } from '@/lib/db'
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const f = await one("select mime,data from files where id=$1 and kind='image'", [(await params).id])
  if (!f) return new Response('Not found', { status: 404 })
  return new Response(new Uint8Array(f.data), { headers: { 'content-type': f.mime, 'cache-control': 'public, max-age=31536000, immutable' } })
}
