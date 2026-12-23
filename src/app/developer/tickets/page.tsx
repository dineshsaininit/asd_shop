import Link from 'next/link'
import { Empty, Head, Status, Table, Tabs } from '@/components/ui'
import { needAdmin } from '@/lib/auth'
import { q } from '@/lib/db'
import { ago } from '@/lib/format'
export default async function Page({ searchParams }: { searchParams: Promise<{ status?: string }> }) { await needAdmin(); const st = (await searchParams).status ?? 'open', rows = await q("select t.*,u.name,u.email from tickets t join users u on u.id=t.user_id where $1='all' or t.status=$1 order by t.updated_at desc limit 200", [st]); return <><Head title="Support" /><Tabs at={st} href={(k) => `/developer/tickets?status=${k}`} items={[['open', 'Needs a reply'], ['answered', 'Answered'], ['closed', 'Closed'], ['all', 'All']]} />{rows.length ? <Table head={['Ticket', 'From', 'Updated', 'Status']}>{rows.map((t) => <tr key={t.id}><td><Link href={`/developer/tickets/${t.id}`} className="link">{t.subject}</Link><br /><span className="text-sm text-mute">#{t.id}, {t.topic}</span></td><td>{t.name}<br /><span className="text-sm text-mute">{t.email}</span></td><td>{ago(t.updated_at)}</td><td><Status s={t.status} /></td></tr>)}</Table> : <Empty title="No tickets here" />}</> }
