import 'server-only'
import { revalidatePath } from 'next/cache'
import { Oops } from './commerce'

export type Result = { ok?: string; error?: string; go?: string; data?: unknown }
export async function run(fn: () => Promise<Result | void>): Promise<Result> {
  try {
    const r = await fn()
    revalidatePath('/', 'layout')
    return r ?? {}
  } catch (e) {
    if (typeof (e as { digest?: string })?.digest === 'string') throw e
    if (e instanceof Oops) return { error: e.message }
    console.error(e)
    return { error: 'Something went wrong on our side. Please try again.' }
  }
}
type O = { min?: number; max?: number; label?: string; re?: RegExp; hint?: string }
export function str(fd: FormData, k: string, o: O = {}) {
  const raw = fd.get(k), v = (typeof raw === 'string' ? raw : '').trim(), label = o.label ?? k
  if (v.length < (o.min ?? 0)) throw new Oops(o.min === 1 ? `${label} is required.` : `${label} needs at least ${o.min} characters.`)
  if (v.length > (o.max ?? 300)) throw new Oops(`${label} is too long (${o.max ?? 300} characters at most).`)
  if (v && o.re && !o.re.test(v)) throw new Oops(o.hint ?? `${label} doesn't look right.`)
  return v
}
export function int(v: unknown, lo = 1, hi = 2147483647, label = 'Number') {
  const n = typeof v === 'string' ? Number(v.trim() || NaN) : Number(v)
  if (!Number.isInteger(n) || n < lo || n > hi) throw new Oops(`${label} must be a whole number between ${lo.toLocaleString('en-IN')} and ${hi.toLocaleString('en-IN')}.`)
  return n
}
/** Rupees typed in a form → paise. */
export function rupees(v: unknown, label = 'Amount', lo = 0, hi = 20000000) {
  const n = Number(String(v ?? '').replace(/[₹,\s]/g, '') || NaN)
  if (!Number.isFinite(n) || n < lo || n > hi) throw new Oops(`${label} must be between ₹${lo} and ₹${hi.toLocaleString('en-IN')}.`)
  return Math.round(n * 100)
}
export const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
export const GSTIN = /^\d{2}[A-Z]{5}\d{4}[A-Z][A-Z\d]Z[A-Z\d]$/
export const PAN = /^[A-Z]{5}\d{4}[A-Z]$/
export function url(fd: FormData, k: string, label: string) {
  const v = str(fd, k, { max: 500, label })
  if (!v) return null
  try { const u = new URL(v); if (u.protocol === 'https:' || u.protocol === 'http:') return u.href } catch {}
  throw new Oops(`${label} must be a full link starting with https://`)
}
