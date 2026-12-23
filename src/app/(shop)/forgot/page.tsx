import { forgot } from '@/actions/account'
import { AuthShell } from '@/components/Auth'
import { Form, Submit } from '@/components/client'
import { Field } from '@/components/ui'
export default function Page() { return <AuthShell title="Reset your password" sub="We'll email you a link that works for one hour."><Form action={forgot} className="space-y-4"><Field label="Email"><input name="email" type="email" className="field" required /></Field><Submit className="btn-brand w-full">Send the link</Submit></Form></AuthShell> }
