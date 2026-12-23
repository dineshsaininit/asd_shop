import 'server-only'
import { int, rupees, str } from './act'
import { Oops } from './commerce'
import { one } from './db'

export async function createCoupon(fd: FormData, sellerId: number | null) {
  const code = str(fd, 'code', { min: 3, max: 20, label: 'Code' }).toUpperCase()
  if (!/^[A-Z0-9]+$/.test(code)) throw new Oops('Use only letters and numbers in the code.')
  const kind = fd.get('kind') === 'flat' ? 'flat' : 'percent'
  const value = kind === 'flat' ? rupees(fd.get('value'), 'Discount', 1) : int(fd.get('value'), 1, 100, 'Discount percent')
  const opt = (k: string) => (str(fd, k) ? fd.get(k) : null)
  const until = str(fd, 'expires')
  const r = await one('insert into coupons (code,seller_id,kind,value,min_total,max_discount,usage_limit,per_user,expires_at,public) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) on conflict (code) do nothing returning id',
    [code, sellerId, kind, value, opt('min_total') ? rupees(fd.get('min_total'), 'Minimum order') : 0, kind === 'percent' && opt('max_discount') ? rupees(fd.get('max_discount'), 'Largest discount', 1) : null,
      opt('usage_limit') ? int(fd.get('usage_limit'), 1, 1000000, 'Total uses') : null, opt('per_user') ? int(fd.get('per_user'), 1, 1000, 'Uses per customer') : 1, until ? new Date(`${until}T23:59:59+05:30`) : null, fd.get('public') === 'on'])
  if (!r) throw new Oops('That code is already taken.')
}
