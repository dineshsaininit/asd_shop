// Clears every product, store, order and customer. Keeps admins, categories and settings. Use before going live to remove demo data.
if (process.argv[2] !== '--yes') { console.error('This deletes ALL stores, products, orders and customers (admins stay).\nRun: npm run db:reset -- --yes'); process.exit(1) }
const { db } = await import('./_db.mjs')
await db.query('begin')
await db.query('truncate sellers, products, plans, orders, order_items, payments, licenses, payouts, ledger, coupons, tickets, notifications, cart_items, wishlist, audit, webhook_events, files restart identity cascade')
const { rowCount } = await db.query("delete from users where role <> 'admin'")
await db.query('commit')
console.log(`Cleared. ${rowCount} customer accounts removed.`)
await db.end()
