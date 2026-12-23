import { getUser } from '@/lib/auth'
import { q } from '@/lib/db'
const cell = (v: unknown) => { let s = v instanceof Date ? v.toISOString() : String(v ?? ''); if (/^[=+\-@\t]/.test(s) && Number.isNaN(Number(s))) s = `'${s}`; return `"${s.replaceAll('"', '""')}"` }
export async function GET(req: Request) {
  const u = await getUser(), all = new URL(req.url).searchParams.get('all') === '1'
  if (!u || (all ? u.role !== 'admin' : !u.sellerId)) return new Response('Not allowed', { status: 403 })
  const rows = await q(`select o.paid_at date, o.number order_number, s.store_name store, i.title product, i.plan_name plan, i.qty, i.unit_price/100.0 price, i.discount/100.0 discount, i.total/100.0 paid, i.commission/100.0 commission, i.earning/100.0 seller_earning, i.status, o.billing->>'state' state, o.billing->>'gstin' buyer_gstin
    from order_items i join orders o on o.id=i.order_id join sellers s on s.id=i.seller_id where o.paid_at is not null ${all ? '' : 'and i.seller_id=$1'} order by o.paid_at desc limit 20000`, all ? [] : [u.sellerId])
  const cols = Object.keys(rows[0] ?? { empty: 1 })
  return new Response('\ufeff' + [cols.join(','), ...rows.map((r) => cols.map((c) => cell(r[c])).join(','))].join('\r\n'), { headers: { 'content-type': 'text/csv; charset=utf-8', 'content-disposition': 'attachment; filename="orders.csv"' } })
}
