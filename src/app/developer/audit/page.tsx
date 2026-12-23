import { Empty, Head, Table } from '@/components/ui'
import { needAdmin } from '@/lib/auth'
import { q } from '@/lib/db'
import { dayTime } from '@/lib/format'
export default async function Page() { await needAdmin(); const rows = await q('select a.*,u.name from audit a left join users u on u.id=a.actor_id order by a.id desc limit 300'); return <><Head title="Activity log" sub="Every change made in this portal" />{rows.length ? <Table head={['When', 'Who', 'What', 'Target', 'Details']}>{rows.map((a) => <tr key={a.id}><td className="whitespace-nowrap">{dayTime(a.created_at)}</td><td>{a.name}</td><td className="font-semibold">{a.action}</td><td>{a.target}</td><td className="text-mute">{a.detail}</td></tr>)}</Table> : <Empty title="Nothing logged yet" />}</> }
