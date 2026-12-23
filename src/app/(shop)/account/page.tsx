import Link from 'next/link'
import { changePassword, logout, saveProfile } from '@/actions/account'
import { ActBtn, Form, Submit } from '@/components/client'
import { Field } from '@/components/ui'
import { needUser } from '@/lib/auth'
import { STATES } from '@/lib/states'
export const metadata = { title: 'Your account' }
export default async function Page() {
  const u = await needUser('/account')
  return <div className="wrap max-w-4xl! pt-8"><div className="mb-6 flex flex-wrap items-center justify-between gap-3"><h1 className="text-3xl">Your account</h1><div className="flex flex-wrap gap-2"><Link href="/orders" className="btn-line">Orders</Link><Link href="/messages" className="btn-line">Messages</Link><Link href="/wishlist" className="btn-line">Wishlist</Link><Link href="/support" className="btn-line">Support</Link>{u.sellerStatus && u.sellerStatus !== 'unpaid' ? <Link href="/seller" className="btn-line">Seller portal</Link> : <Link href="/sell" className="btn-line">Open a store</Link>}<ActBtn action={logout}>Sign out</ActBtn></div></div>
    <div className="card p-6"><h2 className="mb-4 text-xl">Profile</h2><Form action={saveProfile} className="grid gap-4 sm:grid-cols-2"><Field label="Name"><input name="name" className="field" defaultValue={u.name} required /></Field><Field label="Email" hint="Write to support to change this"><input className="field opacity-60" value={u.email} disabled /></Field><Field label="Mobile number"><input name="phone" type="tel" className="field" defaultValue={u.phone ?? ''} /></Field><Field label="State"><select name="state" className="field" defaultValue={u.state ?? ''}><option value="">Not set</option>{STATES.map((s) => <option key={s}>{s}</option>)}</select></Field><Field label="Company"><input name="company" className="field" defaultValue={u.company ?? ''} /></Field><Field label="GSTIN"><input name="gstin" className="field uppercase" defaultValue={u.gstin ?? ''} /></Field><div><Submit>Save profile</Submit></div></Form></div>
    <div className="card mt-5 p-6"><h2 className="mb-4 text-xl">Password</h2><Form action={changePassword} reset className="grid gap-4 sm:grid-cols-2"><Field label="Current password"><input name="current" type="password" autoComplete="current-password" className="field" required /></Field><Field label="New password" hint="At least 8 characters"><input name="password" type="password" autoComplete="new-password" minLength={8} className="field" required /></Field><div><Submit className="btn-line">Change password</Submit></div></Form></div></div>
}
