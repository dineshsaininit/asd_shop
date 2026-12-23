import { reset } from '@/actions/account'
import { AuthShell } from '@/components/Auth'
import { Form, Submit } from '@/components/client'
import { Field } from '@/components/ui'
export const metadata = { title: 'New password', referrer: 'no-referrer' as const }
export default async function Page({ searchParams }: { searchParams: Promise<{ token?: string }> }) { return <AuthShell title="Choose a new password"><Form action={reset} className="space-y-4"><input type="hidden" name="token" value={String((await searchParams).token ?? '')} /><Field label="New password" hint="At least 8 characters"><input name="password" type="password" autoComplete="new-password" minLength={8} className="field" required /></Field><Submit className="btn-brand w-full">Save password</Submit></Form></AuthShell> }
