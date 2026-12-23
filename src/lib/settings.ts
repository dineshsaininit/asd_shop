import 'server-only'
import { cached, q } from './db'

export type Settings = {
  sellerFee: number; commissionBps: number; advanceBps: number; gstBps: number; refundDays: number; minPayout: number
  autoApprove: boolean; announcement: string; supportEmail: string; salesPaused: boolean
}
export const settings = () => cached('settings', 30_000, async (): Promise<Settings> => {
  const s = Object.fromEntries((await q('select key, value from settings')).map((r) => [r.key, r.value]))
  return {
    sellerFee: +s.seller_fee, commissionBps: +s.commission_bps, advanceBps: +(s.advance_bps ?? 1000), gstBps: +s.gst_bps, refundDays: +s.refund_days, minPayout: +s.min_payout,
    autoApprove: s.auto_approve === '1', announcement: s.announcement, supportEmail: s.support_email, salesPaused: s.sales_paused === '1',
  }
})
export const categories = () => cached('categories', 60_000, () => q('select * from categories where active order by sort, name'))
export const appUrl = () => (process.env.APP_URL || process.env.RENDER_EXTERNAL_URL || 'http://localhost:3000').replace(/\/$/, '')
