'use server'
import { EMAIL, GSTIN, int, PAN, rupees, run, str, url } from '@/lib/act'
import { needSeller, needUser } from '@/lib/auth'
import { notify, Oops, requestPayout, tellAdmins } from '@/lib/commerce'
import { seal } from '@/lib/crypto'
import { one, pool, q, tx, type Db } from '@/lib/db'
import { slugify } from '@/lib/format'
import { settings } from '@/lib/settings'

const db = () => pool() as unknown as Db
const PLATFORMS = ['Windows', 'macOS', 'Linux', 'Web', 'Android', 'iOS']
const PATTERNS = ['circuit', 'matrix', 'wave', 'orbit', 'bars', 'signal', 'radar', 'data', 'code', 'layers', 'network']

const storeFields = (fd: FormData) => {
  const gstin = str(fd, 'gstin', { max: 15 }).toUpperCase(), pan = str(fd, 'pan', { min: 10, max: 10, label: 'PAN' }).toUpperCase()
  if (!PAN.test(pan)) throw new Oops('That PAN is not valid. It looks like ABCDE1234F.')
  if (gstin && !GSTIN.test(gstin)) throw new Oops('That GSTIN is not valid. Leave it empty if you are not registered.')
  return [str(fd, 'store_name', { min: 3, max: 50, label: 'Store name' }), str(fd, 'tagline', { max: 120, label: 'Tagline' }), str(fd, 'about', { max: 2000, label: 'About' }),
    str(fd, 'support_email', { min: 5, max: 160, label: 'Support email', re: EMAIL }), url(fd, 'website', 'Website'), str(fd, 'legal_name', { min: 3, max: 120, label: 'Legal name' }), pan, gstin || null]
}
export async function applyStore(fd: FormData) {
  return run(async () => {
    const u = await needUser('/sell'), f = storeFields(fd)
    if (!fd.get('agree')) throw new Oops('Please accept the seller terms.')
    const had = await one('select id,status from sellers where user_id=$1', [u.id])
    if (had && had.status !== 'unpaid') throw new Oops('You already have a store.')
    if (had) await q('update sellers set store_name=$2,tagline=$3,about=$4,support_email=$5,website=$6,legal_name=$7,pan=$8,gstin=$9 where id=$1', [had.id, ...f])
    else {
      const base = slugify(f[0] as string), taken = await one('select 1 x from sellers where slug=$1', [base])
      await q('insert into sellers (user_id,slug,store_name,tagline,about,support_email,website,legal_name,pan,gstin) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)', [u.id, taken ? `${base}-${u.id}` : base, ...f])
    }
    return { ok: 'Details saved', go: '/sell?step=pay' }
  })
}
export async function saveStore(fd: FormData) {
  return run(async () => {
    const u = await needSeller(), f = storeFields(fd)
    const s = await one('select legal_name,pan,gstin,status from sellers where id=$1', [u.sellerId])
    const kyc = s!.legal_name !== f[5] || s!.pan !== f[6] || s!.gstin !== f[7]
    // Changing legal identity, or fixing a rejected application, sends the store back to review.
    const review = s!.status === 'rejected' || (s!.status === 'approved' && kyc)
    await q(`update sellers set store_name=$2,tagline=$3,about=$4,support_email=$5,website=$6,legal_name=$7,pan=$8,gstin=$9, hue=$10 ${review ? ", status='pending', status_note=null" : ''} where id=$1`, [u.sellerId, ...f, int(fd.get('hue') ?? 330, 0, 360, 'Colour')])
    if (review) await tellAdmins(db(), 'Store needs another review', String(f[0]), '/developer/sellers')
    return { ok: review ? 'Saved and sent for review' : 'Store saved' }
  })
}
export async function savePayoutAccount(fd: FormData) {
  return run(async () => {
    const u = await needSeller(), holder = str(fd, 'holder', { min: 3, max: 120, label: 'Account holder name' })
    if (fd.get('method') === 'upi') {
      const upi = str(fd, 'upi', { min: 5, max: 80, label: 'UPI ID', re: /^[\w.-]{2,}@[a-zA-Z]{2,}$/, hint: 'That UPI ID is not valid. It looks like name@bank.' })
      await q("insert into payout_accounts (seller_id,method,holder,upi) values ($1,'upi',$2,$3) on conflict (seller_id) do update set method='upi',holder=$2,upi=$3,account_enc=null,last4=null,ifsc=null,bank=null,updated_at=now()", [u.sellerId, holder, upi])
    } else {
      const acc = str(fd, 'account', { min: 9, max: 18, label: 'Account number', re: /^\d+$/, hint: 'Account number should be digits only.' })
      if (acc !== str(fd, 'account2')) throw new Oops('The two account numbers do not match.')
      const ifsc = str(fd, 'ifsc', { min: 11, max: 11, label: 'IFSC' }).toUpperCase()
      if (!/^[A-Z]{4}0[A-Z0-9]{6}$/.test(ifsc)) throw new Oops('That IFSC is not valid. It looks like HDFC0001234.')
      await q("insert into payout_accounts (seller_id,method,holder,account_enc,last4,ifsc,bank) values ($1,'bank',$2,$3,$4,$5,$6) on conflict (seller_id) do update set method='bank',holder=$2,account_enc=$3,last4=$4,ifsc=$5,bank=$6,upi=null,updated_at=now()",
        [u.sellerId, holder, seal(acc), acc.slice(-4), ifsc, str(fd, 'bank', { min: 2, max: 60, label: 'Bank name' })])
    }
    await notify(db(), u.id, 'Payout account changed', "If this wasn't you, change your password and contact support now.", '/seller/payouts')
    return { ok: 'Payout account saved' }
  })
}
export async function askPayout(fd: FormData) {
  return run(async () => { const u = await needSeller(); await requestPayout(u.sellerId, rupees(fd.get('amount'), 'Amount', 1)); return { ok: 'Payout requested' } })
}

type PlanIn = { id?: number; name: string; price: string; mrp: string; term: string; seats: string; perks: string }
export async function saveProduct(productId: number | null, fd: FormData) {
  return run(async () => {
    const u = await needSeller()
    if (u.sellerStatus === 'suspended') throw new Oops('Your store is suspended. Contact support.')
    const old = productId ? await one('select * from products where id=$1 and seller_id=$2', [int(productId), u.sellerId]) : null
    if (productId && !old) throw new Oops('Product not found.')
    const name = str(fd, 'name', { min: 3, max: 60, label: 'Product name' })
    const cat = await one('select id from categories where id=$1 and active', [int(fd.get('category_id') ?? 0, 1, undefined, 'Category')])
    if (!cat) throw new Oops('Choose a category.')
    const platforms = fd.getAll('platforms').map(String).filter((p) => PLATFORMS.includes(p))
    if (!platforms.length) throw new Oops('Choose at least one platform.')
    const delivery = str(fd, 'delivery'), key_mode = fd.get('key_mode') === 'pool' ? 'pool' : 'auto'
    if (!['license', 'download', 'saas'].includes(delivery)) throw new Oops('Choose how buyers get the software.')
    const access = url(fd, 'access_url', 'Login link')
    if (delivery === 'saas' && !access) throw new Oops('Add the login link buyers should open.')
    let raw: PlanIn[] = []
    try { raw = JSON.parse(str(fd, 'plans', { max: 20000 })) } catch {}
    if (!Array.isArray(raw) || !raw.length) throw new Oops('Add at least one plan with a price.')
    if (raw.length > 6) throw new Oops('Six plans at most.')
    const plans = raw.map((p, i) => {
      const nm = String(p.name ?? '').trim().slice(0, 40), price = rupees(p.price, `Price of plan ${i + 1}`)
      if (!nm) throw new Oops(`Plan ${i + 1} needs a name.`)
      const mrp = String(p.mrp ?? '').trim() ? rupees(p.mrp, `MRP of plan ${i + 1}`) : price
      if (mrp < price) throw new Oops(`${nm}: MRP can't be lower than the price.`)
      return { id: p.id ? int(p.id) : null, nm, price, mrp, term: p.term ? int(p.term, 1, 3650, 'Term') : null, seats: int(p.seats || 1, 1, 100000, 'Devices'), perks: String(p.perks ?? '').slice(0, 600) }
    })
    const dealPct = fd.get('deal_pct') ? int(fd.get('deal_pct'), 0, 90, 'Deal discount') : 0, de = str(fd, 'deal_ends_at')
    const dealEnd = dealPct && de ? new Date(`${de}T23:59:59+05:30`) : null
    if (dealPct && (!dealEnd || Number.isNaN(+dealEnd))) throw new Oops('Choose the last day of the deal.')
    const images = str(fd, 'images', { max: 1000 }).split(',').filter((x) => /^[\w-]{20,60}$/.test(x)).slice(0, 8)
    if (images.length && (await one("select count(*) n from files where id=any($1::text[]) and seller_id=$2 and kind='image'", [images, u.sellerId]))!.n !== images.length) throw new Oops('One of the images could not be found. Please upload it again.')
    const vals = [cat.id, name, str(fd, 'tagline', { min: 10, max: 120, label: 'Short pitch' }), str(fd, 'description', { min: 40, max: 8000, label: 'Description' }),
      str(fd, 'features', { max: 3000, label: 'Features' }).split('\n').map((x) => x.trim()).filter(Boolean).slice(0, 20), platforms, str(fd, 'requirements', { max: 600 }), delivery, key_mode, access,
      str(fd, 'version', { max: 20 }) || '1.0', url(fd, 'demo_url', 'Demo link'), url(fd, 'docs_url', 'Documentation link'), int(fd.get('palette') ?? 0, 0, 11, 'Palette'),
      PATTERNS.includes(str(fd, 'pattern')) ? str(fd, 'pattern') : 'circuit', images, dealPct, dealEnd]
    const submit = fd.get('intent') === 'submit', auto = (await settings()).autoApprove && u.sellerStatus === 'approved'
    // A live product whose words change stays live; the audit trail and moderation tools cover abuse.
    const status = submit ? (old?.status === 'live' || auto ? 'live' : 'pending') : old?.status === 'live' ? 'live' : 'draft'
    const id = await tx(async (d) => {
      let pid = old?.id
      if (pid) await d.query(`update products set category_id=$2,name=$3,tagline=$4,description=$5,features=$6,platforms=$7,requirements=$8,delivery=$9,key_mode=$10,access_url=$11,version=$12,demo_url=$13,docs_url=$14,palette=$15,pattern=$16,images=$17,deal_pct=$18,deal_ends_at=$19,status=$20,status_note=null,updated_at=now(),published_at=case when $20='live' then coalesce(published_at,now()) else published_at end where id=$1`, [pid, ...vals, status])
      else {
        const base = slugify(name), taken = (await d.query('select 1 from products where slug=$1', [base])).rows[0]
        pid = (await d.query(`insert into products (seller_id,slug,category_id,name,tagline,description,features,platforms,requirements,delivery,key_mode,access_url,version,demo_url,docs_url,palette,pattern,images,deal_pct,deal_ends_at,status,published_at)
          values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20,$21,case when $21='live' then now() end) returning id`, [u.sellerId, taken ? `${base}-${Date.now().toString(36)}` : base, ...vals, status])).rows[0].id
      }
      await d.query('update products set custom=$2 where id=$1', [pid, fd.get('custom') !== '0'])
      await d.query('update plans set active=false where product_id=$1', [pid])
      for (const [i, p] of plans.entries()) {
        const a = [pid, p.nm, p.price, p.mrp, p.term, p.seats, p.perks, i]
        const upd = p.id ? await d.query('update plans set name=$2,price=$3,mrp=$4,term_days=$5,seats=$6,perks=$7,sort=$8,active=true where product_id=$1 and id=$9', [...a, p.id]) : null
        if (!upd?.rowCount) await d.query('insert into plans (product_id,name,price,mrp,term_days,seats,perks,sort) values ($1,$2,$3,$4,$5,$6,$7,$8)', a)
      }
      if (status === 'pending' && old?.status !== 'pending') await tellAdmins(d, 'Product to review', `${name} by ${u.storeName}`, '/developer/products?status=pending')
      return pid as number
    })
    return { ok: status === 'live' ? 'Saved. Your product is live.' : status === 'pending' ? 'Sent for review' : 'Draft saved', go: productId ? undefined : `/seller/products/${id}` }
  })
}
export async function setProductStatus(id: number, to: 'archived' | 'draft') {
  return run(async () => {
    const u = await needSeller()
    if (to !== 'archived' && to !== 'draft') throw new Oops('Unknown status.')
    await q('update products set status=$3, updated_at=now() where id=$1 and seller_id=$2', [int(id), u.sellerId, to])
    return { ok: to === 'archived' ? 'Taken off sale. Existing buyers keep access.' : 'Moved to drafts' }
  })
}
const mine = async (id: unknown) => {
  const u = await needSeller(), p = await one('select * from products where id=$1 and seller_id=$2', [int(id), u.sellerId])
  if (!p) throw new Oops('Product not found.')
  return { u, p }
}
export async function addRelease(productId: number, fd: FormData) {
  return run(async () => {
    const { u, p } = await mine(productId), version = str(fd, 'version', { min: 1, max: 20, label: 'Version' }), link = url(fd, 'url', 'Download link'), file = str(fd, 'file_id', { max: 60 })
    if (!file && !link) throw new Oops('Upload a file or paste a download link.')
    if (file && !(await one("select 1 x from files where id=$1 and seller_id=$2 and kind='build'", [file, u.sellerId]))) throw new Oops('The upload was not found. Please try again.')
    await q('insert into releases (product_id,version,notes,file_id,url) values ($1,$2,$3,$4,$5)', [p.id, version, str(fd, 'notes', { max: 2000 }), file || null, file ? null : link])
    await q('update products set version=$2 where id=$1', [p.id, version])
    await q("insert into notifications (user_id,title,body,href) select distinct user_id, $2, $3, '/library' from licenses where product_id=$1 and status='active' and (expires_at is null or expires_at>now())", [p.id, `${p.name} ${version} is out`, 'Get the new version from your library.'])
    return { ok: `Version ${version} released. Buyers were notified.` }
  })
}
export async function deleteRelease(id: number) {
  return run(async () => {
    const u = await needSeller()
    const r = await one('delete from releases r using products p where p.id=r.product_id and r.id=$1 and p.seller_id=$2 returning r.file_id', [int(id), u.sellerId])
    if (r?.file_id) await q('delete from files where id=$1', [r.file_id])
    return { ok: 'Release deleted' }
  })
}
export async function addKeys(productId: number, fd: FormData) {
  return run(async () => {
    const { p } = await mine(productId)
    const keys = [...new Set(str(fd, 'keys', { min: 1, max: 100000, label: 'Keys' }).split(/[\n,]+/).map((k) => k.trim()).filter((k) => k.length >= 4 && k.length <= 200))]
    if (!keys.length) throw new Oops('No usable keys found. Put one key on each line.')
    const r = await q('insert into license_pool (product_id,key) select $1, unnest($2::text[]) on conflict do nothing returning id', [p.id, keys])
    // Hand new keys to buyers who are already waiting.
    const given = await tx(async (d) => {
      const waiting = (await d.query("select l.id,l.user_id from licenses l where l.product_id=$1 and l.status='awaiting_key' order by l.id for update", [p.id])).rows
      let n = 0
      for (const w of waiting) {
        const k = (await d.query('select id,key from license_pool where product_id=$1 and license_id is null order by id limit 1 for update skip locked', [p.id])).rows[0]
        if (!k) break
        await d.query("update licenses set key=$2,status='active' where id=$1", [w.id, k.key])
        await d.query('update license_pool set license_id=$1 where id=$2', [w.id, k.id])
        await notify(d, w.user_id, 'Your licence key is ready', p.name, '/library')
        n++
      }
      return n
    })
    return { ok: `${r.length} keys added${given ? `, ${given} sent to waiting buyers` : ''}` }
  })
}
export async function replyReview(id: number, fd: FormData) {
  return run(async () => {
    const u = await needSeller()
    const r = await one('update reviews r set reply=$3 from products p where p.id=r.product_id and r.id=$1 and p.seller_id=$2 returning r.user_id,p.name,p.slug', [int(id), u.sellerId, str(fd, 'body', { min: 2, max: 1000, label: 'Reply' })])
    if (!r) throw new Oops('Review not found.')
    await notify(db(), r.user_id, 'The seller replied to your review', r.name, `/p/${r.slug}#reviews`)
    return { ok: 'Reply posted' }
  })
}
export async function answerQuestion(id: number, fd: FormData) {
  return run(async () => {
    const u = await needSeller()
    const r = await one('update questions x set answer=$3, answered_at=now() from products p where p.id=x.product_id and x.id=$1 and p.seller_id=$2 returning x.user_id,p.name,p.slug', [int(id), u.sellerId, str(fd, 'body', { min: 2, max: 1000, label: 'Answer' })])
    if (!r) throw new Oops('Question not found.')
    await notify(db(), r.user_id, 'Your question was answered', r.name, `/p/${r.slug}#questions`)
    return { ok: 'Answer posted' }
  })
}
export async function saveSellerCoupon(fd: FormData) {
  return run(async () => { const u = await needSeller(); await makeCoupon(fd, u.sellerId); return { ok: 'Coupon created' } })
}
export async function toggleSellerCoupon(id: number) {
  return run(async () => { const u = await needSeller(); await q('update coupons set active=not active where id=$1 and seller_id=$2', [int(id), u.sellerId]); return { ok: 'Coupon updated' } })
}
async function makeCoupon(fd: FormData, sellerId: number | null) {
  const { createCoupon } = await import('@/lib/coupons')
  await createCoupon(fd, sellerId)
}
