import { q } from '@/lib/db'
import { appUrl } from '@/lib/settings'
export const dynamic = 'force-dynamic'
export default async function sitemap() {
  const r = await q("select p.slug,p.updated_at from products p join sellers s on s.id=p.seller_id where p.status='live' and s.status='approved' limit 5000")
  return [{ url: appUrl() }, ...r.map((p) => ({ url: `${appUrl()}/p/${p.slug}`, lastModified: p.updated_at }))]
}
