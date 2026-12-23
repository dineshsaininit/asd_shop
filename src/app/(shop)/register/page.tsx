import Link from 'next/link'
import { register } from '@/actions/account'
import { AuthShell } from '@/components/Auth'
import { Form, Submit } from '@/components/client'
import { Field } from '@/components/ui'
export const metadata = { title: 'Create account' }
export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = String((await searchParams).next ?? '')
  return <AuthShell title="Create your account" sub={<>Already have one? <Link className="link" href={`/login${next ? `?next=${encodeURIComponent(next)}` : ''}`}>Sign in</Link></>}><Form action={register} className="space-y-4"><input type="hidden" name="next" value={next} /><Field label="Your name"><input name="name" autoComplete="name" className="field" required minLength={2} /></Field><Field label="Email"><input name="email" type="email" autoComplete="email" className="field" required /></Field><Field label="Password" hint="At least 8 characters"><input name="password" type="password" autoComplete="new-password" minLength={8} className="field" required /></Field><Submit className="btn-brand w-full">Create account</Submit></Form></AuthShell>
}
