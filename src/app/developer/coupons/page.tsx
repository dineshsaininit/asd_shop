import { saveCoupon, toggleCoupon } from '@/actions/admin'
import { CouponTable, NewCoupon } from '@/components/CouponForm'
import { Head } from '@/components/ui'
import { needAdmin } from '@/lib/auth'
import { q } from '@/lib/db'
export default async function Page() { await needAdmin(); return <><Head title="Coupons" sub="Coupons you create work across the whole shop, and ASD Shop pays for the discount."><NewCoupon action={saveCoupon} /></Head><CouponTable owner rows={await q('select c.*,s.store_name from coupons c left join sellers s on s.id=c.seller_id order by c.id desc')} toggle={toggleCoupon} /></> }
