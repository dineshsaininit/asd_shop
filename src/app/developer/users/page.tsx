import { resetLink, setRole, setUser } from '@/actions/admin'
import { ActBtn, Reveal } from '@/components/client'
import { Find } from '@/components/Note'
import { Head, Status, Table } from '@/components/ui'
import { needAdmin } from '@/lib/auth'
import { q } from '@/lib/db'
import { day, inr } from '@/lib/format'
export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const me = await needAdmin(), s = (await searchParams).q ?? '', rows = await q("select u.*,s.store_name,(select count(*) from orders where user_id=u.id and paid_at is not null) orders,(select coalesce(sum(total),0) from orders where user_id=u.id and status='paid') spent from users u left join sellers s on s.user_id=u.id where $1='' or u.name||' '||u.email||' '||coalesce(u.phone,'') ilike '%'||$1||'%' order by u.id desc limit 200", [s])
  return <><Head title="Users"><Find q={s} hint="Name, email or phone" /></Head><Table head={['User', 'Joined', 'Orders', 'Spent', 'Role', 'Status', '']}>{rows.map((u) => <tr key={u.id}><td><b>{u.name}</b><br /><span className="text-sm text-mute">{u.email}</span></td><td className="whitespace-nowrap">{day(u.created_at)}</td><td className="num">{u.orders}</td><td className="num">{inr(u.spent)}</td><td>{u.role === 'admin' ? 'Admin' : u.store_name ? `Seller, ${u.store_name}` : 'Buyer'}</td><td><Status s={u.status} /></td><td><div className="flex flex-wrap justify-end gap-2"><Reveal action={resetLink.bind(null, u.id)}>Reset link</Reveal>{u.id !== me.id && <><ActBtn className="btn-line btn-sm" confirm={u.role === 'admin' ? `Remove admin access from ${u.email}?` : `Give ${u.email} full control of the developer portal?`} action={setRole.bind(null, u.id, u.role === 'admin' ? 'user' : 'admin')}>{u.role === 'admin' ? 'Remove admin' : 'Make admin'}</ActBtn><ActBtn className={u.status === 'active' ? 'btn-bad btn-sm' : 'btn-brand btn-sm'} confirm={u.status === 'active' ? `Suspend ${u.email}? They will be signed out.` : undefined} action={setUser.bind(null, u.id, u.status === 'active' ? 'suspended' : 'active')}>{u.status === 'active' ? 'Suspend' : 'Restore'}</ActBtn></>}</div></td></tr>)}</Table></>
}
