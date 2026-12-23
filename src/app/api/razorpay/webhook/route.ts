import { one, q } from '@/lib/db'
import { sha } from '@/lib/crypto'
import { Oops, settle } from '@/lib/commerce'
import { webhookSigOk } from '@/lib/razorpay'

export async function POST(req: Request) {
  const raw = await req.text()
  if (!webhookSigOk(raw, req.headers.get('x-razorpay-signature') ?? '')) return new Response('bad signature', { status: 400 })
  const ev = JSON.parse(raw), id = req.headers.get('x-razorpay-event-id') ?? sha(raw)
  if (await one('select 1 x from webhook_events where id=$1', [id])) return new Response('seen')
  const p = ev.payload?.payment?.entity
  try {
    if ((ev.event === 'payment.captured' || ev.event === 'order.paid') && p?.order_id) await settle({ rzpOrderId: p.order_id, rzpPaymentId: p.id, amount: p.amount })
    if (ev.event === 'payment.failed' && p?.order_id) {
      const pay = await one("update payments set status='failed', error=$2 where rzp_order_id=$1 and status='created' returning purpose,ref_id", [p.order_id, p.error_description ?? null])
      if (pay?.purpose === 'order') await q("update orders set status='failed' where id=$1 and status='created'", [pay.ref_id])
    }
  } catch (e) {
    // An unknown order or wrong amount will never succeed on retry; anything else should be retried by Razorpay.
    console.error('webhook', ev.event, (e as Error).message)
    if (!(e instanceof Oops)) return new Response('retry', { status: 500 })
  }
  await q('insert into webhook_events (id,type) values ($1,$2) on conflict do nothing', [id, String(ev.event)])
  return new Response('ok')
}
