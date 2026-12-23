// Fills an EMPTY shop with demo stores, products and orders. Passwords are random and saved to CREDENTIALS.local.md (git-ignored).
import { randomBytes, scryptSync } from 'node:crypto'
import { writeFileSync } from 'node:fs'
import { db } from './_db.mjs'
const Q = async (s, p) => (await db.query(s, p)).rows
if ((await Q('select 1 from sellers limit 1')).length) { console.error('The shop already has stores. Run `npm run db:reset -- --yes` first if you want fresh demo data.'); process.exit(1) }
let s0 = 42
const R = () => ((s0 = (s0 * 1664525 + 1013904223) % 4294967296) / 4294967296), pick = (a) => a[Math.floor(R() * a.length)]
const pass = () => randomBytes(9).toString('base64url')
const hash = (p) => { const s = randomBytes(16); return `${s.toString('hex')}:${scryptSync(p, s, 64).toString('hex')}` }
const ABC = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ', key = () => Array.from({ length: 4 }, () => Array.from(randomBytes(5), (b) => ABC[b % 32]).join('')).join('-')
const admin = pass(), seller = pass(), buyer = pass(), creds = [], nobody = hash(pass())
const user = async (name, email, p, role = 'user', ago = 60) => (await Q("insert into users (name,email,pass,role,is_demo,state,phone,created_at) values ($1,$2,$3,$4,$5,'Maharashtra','9000000000',now()-$6::int*interval '1 day') on conflict (email) do update set pass=$3 returning id", [name, email, p, role, role !== 'admin', ago]))[0].id
await db.query('begin')
await user('ASD Admin', 'admin@asdshop.example', hash(admin), 'admin'); creds.push(['Developer portal', 'admin@asdshop.example', admin])
const stores = [
  ['Aasiom Labs', 'aasiom', 'ERP and field tools for Indian businesses', 330], ['Khata Works', 'khata', 'Billing software shopkeepers actually like', 150], ['Northlight Studio', 'northlight', 'Creative tools with no subscription', 265],
  ['Bitforge', 'bitforge', 'Sharp tools for developers', 220], ['Candle & Co', 'candle', 'Market tools for careful traders', 40], ['Safehouse', 'safehouse', 'Quiet, serious security', 190],
]
const sid = {}
for (const [i, [n, k, t, h]] of stores.entries()) {
  const u = await user(`${n} owner`, i ? `${k}@asdshop.example` : 'seller@asdshop.example', i ? nobody : hash(seller), 'user', 200 - i * 12)
  sid[k] = (await Q("insert into sellers (user_id,store_name,slug,tagline,about,support_email,hue,status,legal_name,pan,fee_paid_at,created_at) values ($1,$2,$3,$4,$5,$6,$7,'approved',$8,'ABCDE1234F',now()-interval '150 days',now()-interval '200 days') returning id", [u, n, k, t, `${n} is a demo store. ${t}.`, `${k}@asdshop.example`, h, `${n} (demo)`]))[0].id
}
creds.push(['Seller portal (Aasiom Labs)', 'seller@asdshop.example', seller])
const cat = Object.fromEntries((await Q('select slug,id from categories')).map((c) => [c.slug, c.id]))
// store, category, name, tagline, palette, pattern, delivery, platforms, price, mrp, features, featured, deal%, dealDays
const P = [
  ['aasiom', 'education', 'School OS', 'Admissions, fees, attendance and report cards in one place', 1, 'tiles', 'saas', ['Web', 'Android'], 14999, 24999, ['Fee collection with receipts', 'Attendance from any phone', 'Report cards and timetables', 'Parent and teacher logins', 'Transport and hostel modules'], 1],
  ['aasiom', 'business', 'Hoarding Manager', 'Track every billboard, booking and site photo on a live map', 0, 'peaks', 'saas', ['Web'], 9999, 15999, ['Live map of all sites', 'Booking calendar with clash warnings', 'Client proposals in one click', 'Print and mounting job sheets'], 1, 25, 4],
  ['aasiom', 'restaurant', 'Table Turn', 'Restaurant tables, kitchen orders and bills without the chaos', 6, 'dots', 'download', ['Windows', 'Android'], 4999, 7999, ['Table map with live status', 'Kitchen display screen', 'Split bills and UPI QR', 'Works without internet'], 1],
  ['aasiom', 'business', 'Task Ladder', 'Hand out work, see who is stuck, finish the week on time', 7, 'stairs', 'saas', ['Web', 'Android'], 2499, 3999, ['Daily task lists for every person', 'Weekly PDF reports', 'Reminders on phone', 'Works on office network']],
  ['aasiom', 'business', 'Barber Book', 'Appointments and staff commission for salons', 9, 'waves', 'download', ['Windows'], 1999, 2999, ['Walk-in and phone bookings', 'Staff commission sheet', 'Customer visit history']],
  ['khata', 'accounting', 'Bill Bolt', 'GST invoices in under ten seconds', 2, 'bars', 'download', ['Windows', 'Android'], 2999, 4999, ['GST, non-GST and export bills', 'Barcode scanning', 'GSTR-1 ready export', 'WhatsApp the bill', 'Stock alerts'], 1, 20, 2],
  ['khata', 'accounting', 'Udhaar Book', 'Know who owes you, and remind them politely', 11, 'grid', 'download', ['Android'], 0, 0, ['Customer ledgers', 'Payment reminders', 'Backup to your own Drive']],
  ['khata', 'restaurant', 'Counter POS', 'A fast billing counter for kirana and retail', 3, 'grid', 'download', ['Windows'], 3999, 5999, ['Touch and keyboard modes', 'Weighing scale support', 'Day-end cash report', 'Loyalty points'], 1],
  ['khata', 'accounting', 'Payslip Pro', 'Salaries, PF and ESI worked out for you', 5, 'stairs', 'saas', ['Web'], 3499, 4999, ['PF, ESI and professional tax', 'Bank transfer file', 'Payslips by email']],
  ['northlight', 'design', 'Pixel Press', 'A photo editor that opens before you blink', 3, 'orbit', 'download', ['Windows', 'macOS'], 1799, 3499, ['Layers and masks', 'Batch editing', 'Raw file support', 'One-click background removal'], 1, 30, 1],
  ['northlight', 'design', 'Reel Cutter', 'Turn one long video into ten short ones', 8, 'rays', 'download', ['Windows', 'macOS'], 2499, 3999, ['Captions in 12 Indian languages', 'Finds the best moments', 'Vertical, square and wide exports'], 1],
  ['northlight', 'design', 'Type Tamasha', '140 Devanagari and Latin display fonts', 10, 'tiles', 'download', ['Windows', 'macOS', 'Linux'], 999, 1999, ['Commercial licence', 'Variable weights', 'Web font files included']],
  ['bitforge', 'developer', 'Query Kitchen', 'A calm database client for people who write SQL all day', 4, 'bars', 'download', ['Windows', 'macOS', 'Linux'], 3299, 4499, ['Postgres, MySQL and SQLite', 'Saved snippets', 'Safe mode for production', 'Fast result grids'], 1],
  ['bitforge', 'developer', 'API Anvil', 'Test, mock and document your APIs offline', 6, 'rings', 'download', ['Windows', 'macOS', 'Linux'], 1499, 2499, ['Collections stored as plain files', 'Mock server', 'Auto-generated docs']],
  ['bitforge', 'developer', 'Log Lantern', 'Search ten million log lines in a second', 1, 'waves', 'license', ['Linux', 'Web'], 5999, 7999, ['Live tail', 'Alerts on patterns', 'Self-hosted, your data stays put']],
  ['bitforge', 'utilities', 'Clip Stack', 'A clipboard that remembers everything', 0, 'dots', 'download', ['Windows', 'macOS'], 499, 999, ['Search your history', 'Pin what you reuse', 'Sync over your own network'], 0, 15, 6],
  ['candle', 'trading', 'Setup Scanner', 'Screen NSE stocks for your exact setup', 4, 'peaks', 'saas', ['Web'], 6999, 9999, ['40 ready-made screens', 'Build your own rules', 'Alerts before the close', 'Two years of backtests'], 1],
  ['candle', 'trading', 'Trade Diary', 'Find out which of your habits lose money', 2, 'stairs', 'download', ['Windows', 'Web'], 1299, 1999, ['Import broker contract notes', 'Mistake tags', 'Monthly review report']],
  ['candle', 'trading', 'Tax Tally', 'Capital gains worked out from your trade file', 9, 'bars', 'saas', ['Web'], 799, 1499, ['Equity, F&O and mutual funds', 'Grandfathering handled', 'CA-ready export']],
  ['safehouse', 'security', 'Vault Nine', 'A password manager your whole family can use', 10, 'orbit', 'download', ['Windows', 'macOS', 'Android', 'iOS'], 1199, 1999, ['Shared family folders', 'Leak checks', 'Works offline'], 1],
  ['safehouse', 'security', 'Backup Bhaiya', 'Set it once. Your files are always safe', 0, 'rings', 'download', ['Windows'], 1599, 2499, ['Back up to disk, NAS or cloud', 'Restore any old version', 'Ransomware watch'], 0, 20, 3],
  ['safehouse', 'utilities', 'Disk Dhobi', 'Clean out gigabytes of junk, safely', 5, 'dots', 'download', ['Windows'], 0, 0, ['Finds duplicate files', 'Shows what is using space', 'Undo for seven days']],
  ['aasiom', 'education', 'Coaching Desk', 'Batches, tests and fees for coaching classes', 11, 'rays', 'saas', ['Web', 'Android'], 4999, 6999, ['Batch timetable', 'Online tests with ranks', 'Fee reminders']],
  ['northlight', 'education', 'Akshar Play', 'Hindi and English letters for ages three to seven', 7, 'rings', 'license', ['Android', 'iOS'], 399, 799, ['No ads', 'Works offline', '60 small games']],
]
const slug = (x) => x.toLowerCase().replace(/[^a-z0-9]+/g, '-'), prods = []
for (const [i, [st, c, name, tag, pal, pat, del, plat, price, mrp, feats, feat, deal, dd]] of P.entries()) {
  const desc = `${name} does one job well: ${/^[A-Z]{2}/.test(tag) ? tag : tag.charAt(0).toLowerCase() + tag.slice(1)}.\n\nSet-up takes a few minutes, and there is nothing to configure before you see it working. It runs well on ordinary computers and slow connections.\n\nEvery plan includes free updates while your licence is active and support from the people who wrote the software.\n\nThis is a demo listing.`
  const id = (await Q(`insert into products (seller_id,category_id,slug,name,tagline,description,features,platforms,requirements,delivery,access_url,version,palette,pattern,status,featured,deal_pct,deal_ends_at,created_at,published_at,updated_at)
    values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,'live',$15,$16,$17,now()-$18::int*interval '1 day',now()-$18::int*interval '1 day',now()-interval '6 days') returning id`,
    [sid[st], cat[c], slug(name), name, tag, desc, feats, plat, plat.includes('Windows') ? 'Windows 10 or newer, 4 GB RAM' : plat.includes('Web') ? 'Any modern browser' : 'Android 9 or iOS 15', del, del === 'saas' ? 'https://example.com/login' : null, `${1 + (i % 4)}.${i % 7}`, pal, { grid: 'matrix', waves: 'wave', peaks: 'signal', tiles: 'circuit', rays: 'radar', dots: 'data', stairs: 'layers', rings: 'network' }[pat] ?? pat, Boolean(feat), deal ?? 0, deal ? new Date(Date.now() + dd * 864e5 + 3.6e6 * 5) : null, 90 - i * 3]))[0].id
  const tiers = price ? [['Starter', 1, 365, 1, 'All core features\nEmail support'], ['Lifetime', 1.8, null, 1, 'Everything in Starter\nPay once, keep it forever'], ['Team', 3.6, null, 5, 'Everything in Lifetime\nFive devices\nPriority support']] : [['Free', 1, null, 1, 'Free for one device']]
  const plans = []
  for (const [k, [n, m, t, seats, perks]] of tiers.entries()) { const pr = price ? Math.round((price * m) / 100) * 100 - 1 : 0, mr = price ? Math.round((mrp * m) / 100) * 100 - 1 : 0; plans.push((await Q('insert into plans (product_id,name,price,mrp,term_days,seats,perks,sort) values ($1,$2,$3,$4,$5,$6,$7,$8) returning *', [id, n, pr * 100, mr * 100, t, seats, perks, k]))[0]) }
  if (del === 'download') {
    const fid = `demo-build-file-${String(id).padStart(6, '0')}`, body = Buffer.from(`${name}\n\nThis is a demo file. A real listing would download the installer here.\n`)
    await Q("insert into files (id,seller_id,kind,name,mime,size,data) values ($1,$2,'build',$3,'application/octet-stream',$4,$5)", [fid, sid[st], `${slug(name)}-demo.txt`, body.length, body])
    await Q("insert into releases (product_id,version,notes,file_id,created_at) values ($1,$2,'Faster start-up and small fixes.',$3,now()-interval '6 days')", [id, `${1 + (i % 4)}.${i % 7}`, fid])
  }
  prods.push({ id, name, sid: sid[st], plans, w: 26 - i + (feat ? 14 : 0), st })
}
const names = ['Priya Sharma', 'Rohan Mehta', 'Ananya Iyer', 'Vikram Rathore', 'Neha Gupta', 'Arjun Nair', 'Kavya Reddy', 'Imran Shaikh', 'Pooja Joshi', 'Sandeep Yadav', 'Meera Pillai', 'Harsh Vora', 'Divya Menon', 'Aman Verma', 'Ritu Saini', 'Karan Malhotra', 'Sneha Kulkarni', 'Farhan Ali', 'Tanvi Desai', 'Mohit Bansal']
const buyers = [await user('Demo Buyer', 'buyer@asdshop.example', hash(buyer), 'user', 30)]; creds.push(['Shopper', 'buyer@asdshop.example', buyer])
for (const [i, n] of names.entries()) buyers.push(await user(n, `demo${i + 1}@asdshop.example`, nobody, 'user', Math.floor(R() * 40)))
const bag = prods.flatMap((p) => Array(p.w).fill(p)), bought = new Map()
for (let i = 0; i < 230; i++) {
  const ago = i < 3 ? i + 1 : Math.pow(R(), 1.35) * 58, u = i < 3 ? buyers[0] : pick(buyers.slice(1)), when = new Date(Date.now() - ago * 864e5), p = i < 3 ? prods[[0, 5, 9][i]] : pick(bag), pl = R() < 0.55 ? p.plans[0] : pick(p.plans)
  if (bought.has(`${u}:${p.id}`)) continue
  const t = pl.price, com = Math.round(t * 0.1)
  const o = (await Q("insert into orders (number,user_id,status,subtotal,tax,total,billing,payment_mode,created_at,paid_at) values ($1,$2,'paid',$3,$4,$3,$5,$6,$7,$7) returning id", [`ASD${when.toISOString().slice(2, 10).replaceAll('-', '')}-${key().slice(0, 6).replace('-', 'X')}`, u, t, t - Math.round(t / 1.18), JSON.stringify({ name: 'Demo Buyer', email: 'buyer@asdshop.example', phone: '9000000000', state: 'Maharashtra' }), t ? 'demo' : 'free', when]))[0].id
  const it = (await Q("insert into order_items (order_id,product_id,plan_id,seller_id,title,plan_name,term_days,seats,qty,unit_price,total,commission,earning,status) values ($1,$2,$3,$4,$5,$6,$7,$8,1,$9,$9,$10,$11,'active') returning id", [o, p.id, pl.id, p.sid, p.name, pl.name, pl.term_days, pl.seats, t, com, t - com]))[0].id
  await Q("insert into payments (purpose,ref_id,user_id,amount,mode,status,created_at,paid_at) values ('order',$1,$2,$3,$4,'paid',$5,$5)", [o, u, t, t ? 'demo' : 'free', when])
  await Q('insert into licenses (order_item_id,user_id,product_id,key,seats,expires_at,created_at) values ($1,$2,$3,$4,$5,$6,$7)', [it, u, p.id, key(), pl.seats, pl.term_days ? new Date(+when + pl.term_days * 864e5) : null, when])
  if (t) await Q("insert into ledger (seller_id,kind,amount,order_item_id,available_at,created_at) values ($1,'sale',$2,$3,$4,$5)", [p.sid, t - com, it, new Date(+when + 7 * 864e5), when])
  bought.set(`${u}:${p.id}`, p)
}
const good = [['Does what it says', 'Had it running before lunch. My staff learned it without any training.'], ['Worth the money', 'Replaced two other tools for us. Support answered the same day.'], ['Fast and simple', 'Opens quickly even on our old office computer.'], ['Very happy', 'The lifetime plan was an easy choice. Updates keep coming.']], ok = [['Good, a few gaps', 'Works well for daily use. I would like more export options.'], ['Solid', 'Took me a day to set up fully, but no problems since.']]
for (const [k, p] of bought) { const u = +k.split(':')[0]; if (u === buyers[0] || R() > 0.62) continue; const r = R() < 0.6 ? 5 : R() < 0.75 ? 4 : 3, [t, b] = pick(r === 5 ? good : ok); await Q("insert into reviews (product_id,user_id,rating,title,body,created_at) values ($1,$2,$3,$4,$5,now()-$6::int*interval '1 day') on conflict do nothing", [p.id, u, r, t, b, Math.floor(R() * 40)]) }
await Q('update products p set rating_avg=r.a,rating_count=r.n from (select product_id,avg(rating)::real a,count(*)::int n from reviews group by 1) r where r.product_id=p.id')
await Q('update products p set sold=x.n from (select product_id,count(*)::int n from order_items group by 1) x where x.product_id=p.id')
await Q("insert into product_views select p.id,current_date-d,(4+random()*30)::int from products p cross join generate_series(0,29) d")
for (const [p, u, b, a] of [[0, 1, 'Can parents pay fees online with UPI?', 'Yes. Each school connects its own payment account.'], [0, 4, 'Is there a Hindi version for teachers?', null], [5, 2, 'Can I move my old bills from Excel?', 'Yes, there is an import screen for customers, items and bills.'], [1, 6, 'How many sites can I add?', null]]) await Q('insert into questions (product_id,user_id,body,answer,answered_at) values ($1,$2,$3,$4,case when $4::text is null then null else now() end)', [prods[p].id, buyers[u], b, a])
await Q("insert into coupons (code,kind,value,min_total,max_discount,expires_at) values ('WELCOME10','percent',10,0,50000,now()+interval '60 days'),('BIGCART','flat',75000,499900,null,now()+interval '30 days'),('NEWYEAR15','percent',15,199900,150000,now()+interval '20 days')")
const u7 = await user('Leela Rao', 'pending@asdshop.example', nobody, 'user', 1)
await Q("insert into sellers (user_id,store_name,slug,tagline,support_email,hue,status,legal_name,pan,fee_paid_at) values ($1,'Monsoon Apps','monsoon','Small apps for farmers','pending@asdshop.example',100,'pending','Leela Rao (demo)','PQRSX6789K',now())", [u7])
await Q("insert into payments (purpose,ref_id,user_id,amount,mode,status,paid_at) select 'seller_fee',id,user_id,99900,'demo','paid',fee_paid_at from sellers")
const tk = (await Q("insert into tickets (user_id,subject,topic) values ($1,'Need the invoice in my company name','order') returning id", [buyers[3]]))[0].id
await Q("insert into ticket_messages (ticket_id,user_id,body) values ($1,$2,'I forgot to add my company name at checkout. Can you help?')", [tk, buyers[3]])
await db.query('commit')
writeFileSync(new URL('../CREDENTIALS.local.md', import.meta.url), `# Demo logins (never commit this file)\n\n${creds.map(([a, b, c]) => `- **${a}**: ${b} / \`${c}\``).join('\n')}\n\nChange the admin login with: npm run admin -- you@example.com "your password"\n`)
console.log('Demo shop ready. Logins are in CREDENTIALS.local.md')
await db.end()
