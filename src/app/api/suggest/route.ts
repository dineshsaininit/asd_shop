import { search } from '@/lib/catalog'
export async function GET(req: Request) {
  const s = (new URL(req.url).searchParams.get('q') ?? '').trim().slice(0, 60)
  if (s.length < 2) return Response.json([])
  const { rows } = await search({ q: s })
  return Response.json(rows.slice(0, 7).map((r) => ({ slug: r.slug, name: r.name, category: r.category, price: r.price, palette: r.palette, pattern: r.pattern })))
}
