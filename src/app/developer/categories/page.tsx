import { saveCategory } from '@/actions/admin'
import { CloseOnDone, Pop, Submit } from '@/components/client'
import { Field, Head, ICONS, Table } from '@/components/ui'
import { needAdmin } from '@/lib/auth'
import { q, type Row } from '@/lib/db'
const F = ({ c }: { c?: Row }) => <CloseOnDone action={saveCategory.bind(null, c?.id ?? null)} className="space-y-4"><Field label="Name"><input name="name" className="field" required defaultValue={c?.name} /></Field><Field label="Short line"><input name="blurb" className="field" defaultValue={c?.blurb} /></Field><Field label="Icon"><select name="icon" className="field" defaultValue={c?.icon}>{Object.keys(ICONS).map((i) => <option key={i}>{i}</option>)}</select></Field><Field label="Order"><input name="sort" className="field" inputMode="numeric" defaultValue={c?.sort ?? 50} /></Field><label className="flex items-center gap-3"><input type="checkbox" name="active" defaultChecked={c?.active ?? true} className="size-4" />Show in the shop</label><Submit className="btn-brand w-full">Save</Submit></CloseOnDone>
export default async function Page() {
  await needAdmin()
  const rows = await q('select c.*,(select count(*) from products where category_id=c.id) n from categories c order by sort,name')
  return <><Head title="Categories"><Pop label="Add category" title="Add category" className="btn-brand"><F /></Pop></Head><Table head={['Category', 'Products', 'Order', 'Shown', '']}>{rows.map((c) => { const I = ICONS[c.icon] ?? ICONS.box; return <tr key={c.id}><td><span className="flex items-center gap-3"><I size={22} className="text-link" /><span><b>{c.name}</b><span className="block text-sm text-mute">{c.blurb}</span></span></span></td><td className="num">{c.n}</td><td className="num">{c.sort}</td><td>{c.active ? 'Yes' : 'No'}</td><td className="text-right"><Pop label="Edit" title={`Edit ${c.name}`} className="btn-line btn-sm"><F c={c} /></Pop></td></tr> })}</Table></>
}
