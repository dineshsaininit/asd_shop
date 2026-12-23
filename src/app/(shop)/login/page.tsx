import Link from 'next/link'
import { redirect } from 'next/navigation'
import { login } from '@/actions/account'
import { AuthShell } from '@/components/Auth'
import { Form, Submit } from '@/components/client'
import { Field } from '@/components/ui'
import { getUser } from '@/lib/auth'
export const metadata = { title: 'Sign in' }
export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const next = String((await searchParams).next ?? '')
  if (await getUser()) redirect(/^\/(?![/\\])/.test(next) ? next : '/')
  return <AuthShell title="Welcome back" sub={<>New here? <Link className="link" href={`/register${next ? `?next=${encodeURIComponent(next)}` : ''}`}>Create an account</Link></>}><Form action={login} className="space-y-4"><input type="hidden" name="next" value={next} /><Field label="Email"><input name="email" type="email" autoComplete="email" className="field" required /></Field><Field label="Password"><input name="password" type="password" autoComplete="current-password" className="field" required /></Field><Submit className="btn-brand w-full">Sign in</Submit><Link href="/forgot" className="link block text-center">Forgot your password?</Link></Form></AuthShell>
}
