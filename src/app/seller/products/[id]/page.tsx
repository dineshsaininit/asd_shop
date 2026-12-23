import Link from 'next/link'
import { notFound } from 'next/navigation'
import { addKeys, deleteRelease, setProductStatus } from '@/actions/seller'
import { ActBtn, Form, Submit } from '@/components/client'
import { Editor, ReleaseForm } from '@/components/Editor'
import { Head, Status } from '@/components/ui'
import { needSeller } from '@/lib/auth'
import { one, q } from '@/lib/db'
import { bytes, day } from '@/lib/format'
import { categories } from '@/lib/settings'
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const u = await needSeller(), id = Number((await params).id), p = Number.isInteger(id) && id < 2 ** 31 && await one('select * from products where id=$1 and seller_id=$2', [id, u.sellerId])
  if (!p) notFound()
  const [plans, rel, keys, cats] = await Promise.all([q('select * from plans where product_id=$1 and active order by sort', [id]), q('select r.*, f.size, f.name from releases r left join files f on f.id=r.file_id where product_id=$1 order by r.id desc', [id]), one('select count(*) filter (where license_id is null) free, count(*) n from license_pool where product_id=$1', [id]), categories()])
  return <><Head title={p.name} sub={<Status s={p.status} />}><Link href={`/p/${p.slug}`} className="btn-line">{p.status === 'live' ? 'View in shop' : 'Preview'}</Link>{p.status === 'archived' ? <ActBtn action={setProductStatus.bind(null, id, 'draft')}>Move to drafts</ActBtn> : <ActBtn action={setProductStatus.bind(null, id, 'archived')} className="btn-bad" confirm="Take this product off sale? People who bought it keep access.">Take off sale</ActBtn>}</Head>
    {p.status_note && <p className="mb-6 rounded-xl bg-badsoft p-4 text-bad"><b>Please fix:</b> {p.status_note}</p>}
    <Editor key={+new Date(p.updated_at)} p={p} plans={plans} cats={cats.map((c) => ({ id: c.id, name: c.name }))} store={u.storeName} />
    <div className="mt-6 grid items-start gap-6 xl:grid-cols-2"><section className="card p-6"><h2 className="mb-4 text-xl">Releases</h2><ReleaseForm id={id} />{rel.length > 0 && <ul className="mt-6 divide-y divide-line border-t border-line">{rel.map((r) => <li key={r.id} className="flex items-center justify-between gap-3 py-3"><span><b>{r.version}</b> <span className="text-mute">{day(r.created_at)}{r.size ? `, ${bytes(r.size)}` : r.url ? ', external link' : ''}</span></span><span className="flex gap-4"><a className="link" href={`/api/download/${r.id}`}>Test download</a><ActBtn action={deleteRelease.bind(null, r.id)} confirm={`Delete version ${r.version}? Buyers will not be able to download it.`} className="font-semibold text-bad">Delete</ActBtn></span></li>)}</ul>}</section>
      {p.key_mode === 'pool' && <section className="card p-6"><h2 className="text-xl">Your licence keys</h2><p className="num mb-4 text-mute">{keys!.free} left of {keys!.n}. The product goes out of stock at zero.</p><Form action={addKeys.bind(null, id)} reset className="space-y-3"><textarea name="keys" className="field font-mono text-sm" placeholder="One key on each line" aria-label="Keys" required /><Submit>Add keys</Submit></Form></section>}</div></>
}
