import { getUser } from '@/lib/auth'
import { one } from '@/lib/db'
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const u = await getUser(), id = Number((await params).id)
  if (!u) return Response.redirect(new URL('/login?next=/library', process.env.APP_URL || process.env.RENDER_EXTERNAL_URL || req.url))
  const r = Number.isInteger(id) && await one(`select r.url, f.name, f.size, f.data from releases r join products p on p.id=r.product_id join sellers s on s.id=p.seller_id left join files f on f.id=r.file_id
    where r.id=$1 and ($3 or s.user_id=$2 or exists (select 1 from licenses l where l.product_id=r.product_id and l.user_id=$2 and l.status<>'revoked' and (l.expires_at is null or l.expires_at>now())))`, [id, u.id, u.role === 'admin'])
  if (!r) return new Response('You need an active licence to download this.', { status: 403 })
  if (r.url) return Response.redirect(r.url)
  if (!r.data) return new Response('File not found', { status: 404 })
  return new Response(new Uint8Array(r.data), { headers: { 'content-type': 'application/octet-stream', 'content-disposition': `attachment; filename="${r.name.replaceAll('"', '')}"`, 'cache-control': 'private, no-store' } })
}
