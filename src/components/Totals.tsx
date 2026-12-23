import { inr } from '@/lib/format'
export function Totals({ t }: { t: { subtotal: number; discount: number; tax: number; total: number; saved?: number } }) {
  const R = ({ k, v, c = '' }: { k: string; v: string; c?: string }) => <div className={`flex justify-between ${c}`}><dt>{k}</dt><dd className="num">{v}</dd></div>
  return <><dl className="space-y-2"><R k="Items" v={inr(t.subtotal)} />{t.discount > 0 && <R k="Coupon" v={`−${inr(t.discount)}`} c="text-ok" />}<R k="GST (included)" v={inr(t.tax)} c="text-mute" /><div className="border-t border-line pt-3"><R k="Total" v={inr(t.total)} c="text-xl font-bold" /></div></dl>{Boolean(t.saved) && <p className="num mt-3 rounded-lg bg-oksoft px-3 py-2 text-[15px] font-semibold text-ok">You save {inr(t.saved!)}</p>}</>
}
