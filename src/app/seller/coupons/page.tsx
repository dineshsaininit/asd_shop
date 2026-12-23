import { saveSellerCoupon, toggleSellerCoupon } from '@/actions/seller'
import { CouponTable, NewCoupon } from '@/components/CouponForm'
import { Head } from '@/components/ui'
import { needSeller } from '@/lib/auth'
import { q } from '@/lib/db'
export default async function Page() { const u = await needSeller(); return <><Head title="Coupons" sub="These work only on your products, and the discount comes out of your share."><NewCoupon action={saveSellerCoupon} /></Head><CouponTable rows={await q('select * from coupons where seller_id=$1 order by id desc', [u.sellerId])} toggle={toggleSellerCoupon} /></> }
