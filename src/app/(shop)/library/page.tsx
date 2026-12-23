import Link from 'next/link'
import { Download, ExternalLink } from 'lucide-react'
import { releaseDevice } from '@/actions/shop'
import { Chip } from '@/components/Chip'
import { ActBtn, CopyBtn } from '@/components/client'
import { Empty, Status } from '@/components/ui'
import { needUser } from '@/lib/auth'
import { q } from '@/lib/db'
import { ago, day } from '@/lib/format'
export const metadata = { title: 'My library' }
export default async function Page() {
  const u = await needUser('/library')
  const rows = await q(`select l.*, p.name, p.slug, p.palette, p.pattern, p.delivery, p.access_url, p.docs_url, s.store_name, (select o.number from order_items i join orders o on o.id=i.order_id join projects pr on pr.order_id=o.id where i.id=l.order_item_id) job, (l.expires_at is not null and l.expires_at<now()) expired,
      (select json_agg(r order by r.id desc) from (select id,version,created_at from releases where product_id=p.id order by id desc limit 3) r) rel,
      (select json_agg(json_build_object('id',a.id,'machine',a.machine,'at',a.last_seen)) from activations a where a.license_id=l.id) devices
    from licenses l join products p on p.id=l.product_id join sellers s on s.id=p.seller_id where l.user_id=$1 and l.status<>'revoked' order by l.id desc`, [u.id])
  return <div className="wrap pt-8"><h1 className="text-3xl">My library</h1><p className="mt-1 mb-6 text-mute">Every licence, download and device in one place.</p>
    {rows.length ? <div className="grid gap-5 lg:grid-cols-2">{rows.map((l) => <article key={l.id} className="card flex gap-8 p-6 pl-8"><Chip name={l.name} maker={l.store_name} palette={l.palette} pattern={l.pattern} w={92} /><div className="min-w-0 flex-1">
      <div className="flex flex-wrap items-center justify-between gap-2"><Link href={`/p/${l.slug}`} className="text-xl font-bold hover:underline">{l.name}</Link>{l.expired ? <span className="pill bg-badsoft text-bad">Expired</span> : <Status s={l.status} />}</div>
      <p className="text-[15px] text-mute">{l.expires_at ? `${l.expired ? 'Ended' : 'Works until'} ${day(l.expires_at)}` : 'Lifetime licence'}, {l.devices?.length ?? 0} of {l.seats} devices used</p>
      {l.key ? <div className="mt-3 flex flex-wrap items-center gap-2"><code className="rounded-lg bg-soft px-3 py-1.5 text-[15px] break-all">{l.key}</code><CopyBtn text={l.key} /></div> : <p className="mt-3 text-warn">The maker is preparing your key.</p>}
      <div className="mt-4 flex flex-wrap gap-2">{l.job && <Link href={`/orders/${l.job}`} className="btn-brand btn-sm"><Download size={15} />Your files</Link>}{l.expired ? <Link href={`/p/${l.slug}`} className="btn-brand btn-sm">Buy again</Link> : <>{l.delivery === 'saas' && l.access_url && <a href={l.access_url} target="_blank" rel="noopener" className="btn-brand btn-sm">Open app <ExternalLink size={15} /></a>}{l.rel?.map((r: { id: number; version: string }, i: number) => <a key={r.id} href={`/api/download/${r.id}`} className={`${i || l.job ? 'btn-line' : 'btn-brand'} btn-sm`}><Download size={15} />{r.version}</a>)}</>}{l.docs_url && <a href={l.docs_url} target="_blank" rel="noopener" className="btn-line btn-sm">Docs</a>}</div>
      {l.devices && <details className="mt-4 text-[15px]"><summary className="font-semibold">Devices</summary><ul className="mt-2 space-y-1">{l.devices.map((a: { id: number; machine: string; at: string }) => <li key={a.id} className="flex items-center justify-between gap-3"><span className="truncate">{a.machine} <span className="text-mute">seen {ago(a.at)}</span></span><ActBtn action={releaseDevice.bind(null, a.id)} className="link">Remove</ActBtn></li>)}</ul></details>}
    </div></article>)}</div> : <Empty title="Your library is empty"><p>Software you buy shows up here with its keys and downloads.</p><Link href="/search" className="btn-brand mt-5">Browse software</Link></Empty>}</div>
}
