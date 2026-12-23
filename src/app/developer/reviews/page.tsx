import { toggleReview } from '@/actions/admin'
import { ActBtn } from '@/components/client'
import { Empty, Head, Stars, Table } from '@/components/ui'
import { needAdmin } from '@/lib/auth'
import { q } from '@/lib/db'
import { ago } from '@/lib/format'
export default async function Page() { await needAdmin(); const rows = await q('select r.*,p.name product,u.name from reviews r join products p on p.id=r.product_id join users u on u.id=r.user_id order by r.id desc limit 200'); return <><Head title="Reviews" sub="Hiding a review removes it from the rating too." />{rows.length ? <Table head={['Product', 'Review', 'By', '']}>{rows.map((r) => <tr key={r.id} className={r.hidden ? 'opacity-50' : ''}><td className="font-semibold">{r.product}</td><td className="max-w-xl"><Stars v={r.rating} /><p className="font-semibold">{r.title}</p><p>{r.body}</p></td><td>{r.name}<br /><span className="text-sm text-mute">{ago(r.created_at)}</span></td><td className="text-right"><ActBtn action={toggleReview.bind(null, r.id)} className="btn-line btn-sm">{r.hidden ? 'Show' : 'Hide'}</ActBtn></td></tr>)}</Table> : <Empty title="No reviews yet" />}</> }
