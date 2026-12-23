'use client'
import { useState } from 'react'
import { savePayoutAccount } from '@/actions/seller'
import { Form, Submit } from './client'
const F = ({ l, children }: { l: string; children: React.ReactNode }) => <label className="block"><span className="label">{l}</span>{children}</label>
export function PayoutAccount({ m, holder }: { m: string; holder: string }) {
  const [t, set] = useState(m)
  return <Form action={savePayoutAccount} reset className="grid gap-4 sm:grid-cols-2"><div className="flex gap-2 sm:col-span-2">{[['bank', 'Bank account'], ['upi', 'UPI']].map(([k, l]) => <label key={k} className={`flex min-h-11 flex-1 cursor-pointer items-center justify-center rounded-xl border font-semibold ${t === k ? 'border-link bg-link/6 ring-1 ring-link' : 'border-line'}`}><input type="radio" name="method" value={k} checked={t === k} onChange={() => set(k)} className="sr-only" />{l}</label>)}</div><F l="Account holder name"><input name="holder" className="field" required defaultValue={holder} /></F>{t === 'upi' ? <F l="UPI ID"><input name="upi" className="field" required placeholder="name@bank" /></F> : <><F l="Bank name"><input name="bank" className="field" required /></F><F l="Account number"><input name="account" className="field" inputMode="numeric" autoComplete="off" required /></F><F l="Account number again"><input name="account2" className="field" inputMode="numeric" autoComplete="off" required /></F><F l="IFSC"><input name="ifsc" className="field uppercase" maxLength={11} required placeholder="HDFC0001234" /></F></>}<div className="self-end"><Submit>Save account</Submit></div></Form>
}
