import 'server-only'
import { hmacOk } from './crypto'

const id = () => process.env.RAZORPAY_KEY_ID || '', secret = () => process.env.RAZORPAY_KEY_SECRET || ''
export const rzpKey = () => id()
export const rzpReady = () => Boolean(id() && secret())
export const demoPay = () => !rzpReady() && process.env.DEMO_PAYMENTS === 'on'

async function api(method: string, path: string, body?: unknown, headers: Record<string, string> = {}) {
  const base = process.env.RAZORPAY_API_BASE || 'https://api.razorpay.com/v1'
  const r = await fetch(base + path, {
    method, cache: 'no-store', signal: AbortSignal.timeout(20_000),
    headers: { authorization: `Basic ${Buffer.from(`${id()}:${secret()}`).toString('base64')}`, 'content-type': 'application/json', ...headers },
    body: body ? JSON.stringify(body) : undefined,
  })
  const j = await r.json().catch(() => ({}))
  if (!r.ok) throw new Error(`Razorpay ${r.status}: ${j?.error?.description ?? 'request failed'}`)
  return j
}
export const createOrder = (amount: number, receipt: string, notes: Record<string, string>) =>
  api('POST', '/orders', { amount, currency: 'INR', receipt, notes }) as Promise<{ id: string }>
type Payment = { id: string; order_id: string; amount: number; currency: string; status: string }
export const fetchPayment = (pid: string) => api('GET', `/payments/${encodeURIComponent(pid)}`) as Promise<Payment>
export const capture = (pid: string, amount: number) => api('POST', `/payments/${encodeURIComponent(pid)}/capture`, { amount, currency: 'INR' }) as Promise<Payment>
export const refund = (pid: string, amount: number, key: string) =>
  api('POST', `/payments/${encodeURIComponent(pid)}/refund`, { amount, speed: 'normal', receipt: key }, { 'X-Refund-Idempotency': key }) as Promise<{ id: string }>
export const checkoutSigOk = (orderId: string, paymentId: string, sig: string) => hmacOk(`${orderId}|${paymentId}`, secret(), sig)
export const webhookSigOk = (raw: string, sig: string) => {
  const s = process.env.RAZORPAY_WEBHOOK_SECRET
  return Boolean(s) && hmacOk(raw, s!, sig)
}
