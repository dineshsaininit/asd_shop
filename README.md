# ASD Shop

A marketplace for software with three portals in one app.

| Portal | Address | For |
|---|---|---|
| Shop | `/` | Browse, compare, buy, get licence keys, downloads and invoices |
| Seller | `/seller` | List products, upload builds, answer buyers, withdraw money |
| Developer | `/developer` | Approve stores and products, refunds, payouts, coupons, settings |

Built with Next.js, Postgres (Neon) and Razorpay.

## How an order works

1. The buyer opens a product, describes what they need, attaches files and pays a 10% advance.
2. The seller accepts it with a delivery date, or declines and the advance is refunded.
3. Both sides talk in the order chat. Files up to 10 MB and links are supported.
4. The seller delivers a file (up to 20 MB), a private link or access details. The buyer sees the message and preview, not the product.
5. The buyer asks for changes or pays the balance, which unlocks everything. The seller earns the total less commission.

The advance (10%) and commission (1.5%) are set in Developer portal > Settings. Sellers can also mark a product "Ready-made", which is paid in full and delivered at once.

## Run it on your computer

Needs Node 22.9 or newer.

```bash
npm install
cp .env.example .env.local   # then fill it in
npm run db:migrate
npm run db:seed              # optional demo data, logins go to CREDENTIALS.local.md
npm run dev
```

## Put it on Render

1. In Render choose **New > Blueprint** and pick this repo. `render.yaml` sets everything up.
2. Fill in `DATABASE_URL`, `APP_SECRET` (same value as in your `.env.local`) and the Razorpay keys.
3. In Razorpay, go to **Settings > Webhooks** and add `https://YOUR-APP.onrender.com/api/razorpay/webhook` with the events
   `payment.captured`, `payment.failed` and `order.paid`. Use the same secret as `RAZORPAY_WEBHOOK_SECRET`.

## Before real customers arrive

```bash
npm run admin -- you@example.com "a long password"   # your own developer login
npm run db:reset -- --yes                            # removes all demo stores, orders, reviews and customers
```

Then remove admin access from the demo admin under **Developer > Users**, and set your support email under **Developer > Settings**.

## How money moves

1. The buyer pays the full amount to the platform's Razorpay account. The server checks the signature, asks Razorpay for the payment, captures it, then delivers the licence. The webhook does the same if the buyer closes the tab early.
2. The seller's share (price minus commission) goes into a ledger and unlocks after the refund window.
3. The seller asks for a payout. An admin sends it from the bank and records the reference number.

A new seller pays a one-time registration fee (₹999, set under **Developer > Settings**) before the store can be reviewed.
A platform coupon is paid for by the platform; a seller coupon comes out of that seller's share.

## Good to know

- On Render the app calls its own `/api/ping` every 10 minutes so the free plan does not put it to sleep.
- Images and builds are stored in Postgres, so nothing is lost when Render restarts. Builds can be up to 20 MB; use a download link for larger ones.
- Sellers can check licences from inside their software. See `/help/licence-api`.
- Without SMTP settings no email is sent. An admin can still create a password reset link under **Developer > Users**.
