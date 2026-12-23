-- Money is stored in paise (integer). Safe to run repeatedly.
create table if not exists users (
  id serial primary key, name text not null, email text not null unique, phone text, pass text not null,
  role text not null default 'user' check (role in ('user','admin')),
  status text not null default 'active' check (status in ('active','suspended')),
  company text, gstin text, state text, is_demo boolean not null default false,
  created_at timestamptz not null default now()
);
create table if not exists sessions (
  token_hash text primary key, user_id int not null references users on delete cascade, expires_at timestamptz not null
);
create table if not exists password_resets (
  token_hash text primary key, user_id int not null references users on delete cascade, expires_at timestamptz not null
);
create table if not exists sellers (
  id serial primary key, user_id int not null unique references users on delete cascade,
  store_name text not null, slug text not null unique, tagline text not null default '', about text not null default '',
  support_email text, website text, hue int not null default 330,
  status text not null default 'unpaid' check (status in ('unpaid','pending','approved','rejected','suspended')),
  status_note text, legal_name text, pan text, gstin text, fee_paid_at timestamptz, commission_bps int,
  created_at timestamptz not null default now()
);
create table if not exists payout_accounts (
  seller_id int primary key references sellers on delete cascade, method text not null check (method in ('bank','upi')),
  holder text not null, account_enc text, last4 text, ifsc text, bank text, upi text, updated_at timestamptz not null default now()
);
create table if not exists categories (
  id serial primary key, slug text not null unique, name text not null, blurb text not null default '',
  icon text not null default 'box', hue int not null default 330, sort int not null default 0, active boolean not null default true
);
create table if not exists files (
  id text primary key, seller_id int references sellers on delete cascade, kind text not null check (kind in ('image','build')),
  name text not null, mime text not null, size int not null, data bytea not null, created_at timestamptz not null default now()
);
create table if not exists products (
  id serial primary key, seller_id int not null references sellers on delete cascade, category_id int not null references categories,
  slug text not null unique, name text not null, tagline text not null default '', description text not null default '',
  features text[] not null default '{}', platforms text[] not null default '{}', requirements text not null default '',
  delivery text not null default 'license' check (delivery in ('license','download','saas')),
  key_mode text not null default 'auto' check (key_mode in ('auto','pool')),
  access_url text, version text not null default '1.0', demo_url text, docs_url text,
  palette int not null default 0, pattern text not null default 'circuit', images text[] not null default '{}',
  status text not null default 'draft' check (status in ('draft','pending','live','rejected','archived')), status_note text,
  featured boolean not null default false, deal_ends_at timestamptz,
  views int not null default 0, sold int not null default 0, rating_avg real not null default 0, rating_count int not null default 0,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(), published_at timestamptz
);
create index if not exists products_live on products (status, category_id);
create index if not exists products_seller on products (seller_id);
create table if not exists plans (
  id serial primary key, product_id int not null references products on delete cascade, name text not null,
  price int not null check (price >= 0), mrp int not null, term_days int, seats int not null default 1,
  perks text not null default '', active boolean not null default true, sort int not null default 0
);
create index if not exists plans_product on plans (product_id);
create table if not exists releases (
  id serial primary key, product_id int not null references products on delete cascade, version text not null, notes text not null default '',
  file_id text references files on delete set null, url text, created_at timestamptz not null default now()
);
create index if not exists releases_product on releases (product_id);
create table if not exists product_views (product_id int not null references products on delete cascade, day date not null, n int not null default 1, primary key (product_id, day));
create table if not exists cart_items (owner text not null, plan_id int not null references plans on delete cascade, qty int not null default 1, added_at timestamptz not null default now(), primary key (owner, plan_id));
create table if not exists wishlist (user_id int not null references users on delete cascade, product_id int not null references products on delete cascade, added_at timestamptz not null default now(), primary key (user_id, product_id));
create table if not exists coupons (
  id serial primary key, code text not null unique, seller_id int references sellers on delete cascade,
  kind text not null check (kind in ('percent','flat')), value int not null, min_total int not null default 0, max_discount int,
  usage_limit int, used int not null default 0, per_user int not null default 1, expires_at timestamptz,
  active boolean not null default true, public boolean not null default true, created_at timestamptz not null default now()
);
create table if not exists orders (
  id serial primary key, number text not null unique, user_id int not null references users,
  status text not null default 'created' check (status in ('created','paid','failed','refunded','partial_refund')),
  subtotal int not null, discount int not null default 0, tax int not null default 0, total int not null,
  coupon_id int references coupons on delete set null, coupon_code text, billing jsonb not null default '{}',
  payment_mode text, created_at timestamptz not null default now(), paid_at timestamptz
);
create index if not exists orders_user on orders (user_id);
create index if not exists orders_paid on orders (paid_at);
create table if not exists order_items (
  id serial primary key, order_id int not null references orders on delete cascade, product_id int not null references products,
  plan_id int references plans on delete set null, seller_id int not null references sellers, title text not null, plan_name text not null,
  term_days int, seats int not null default 1, qty int not null, unit_price int not null, discount int not null default 0, total int not null,
  commission int not null, earning int not null,
  status text not null default 'pending' check (status in ('pending','active','refund_requested','refunding','refunded')),
  refund_reason text, refund_note text, refund_id text, refunded_at timestamptz
);
create index if not exists items_order on order_items (order_id);
create index if not exists items_seller on order_items (seller_id);
create index if not exists items_product on order_items (product_id);
create table if not exists payments (
  id serial primary key, purpose text not null check (purpose in ('order','seller_fee')), ref_id int not null, user_id int not null references users,
  amount int not null, mode text not null check (mode in ('razorpay','demo','free')), rzp_order_id text unique, rzp_payment_id text,
  status text not null default 'created' check (status in ('created','paid','failed')), error text,
  created_at timestamptz not null default now(), paid_at timestamptz
);
create index if not exists payments_ref on payments (purpose, ref_id);
create table if not exists licenses (
  id serial primary key, order_item_id int not null references order_items on delete cascade, user_id int not null references users,
  product_id int not null references products, key text, seats int not null default 1,
  status text not null default 'active' check (status in ('active','awaiting_key','revoked')), expires_at timestamptz, created_at timestamptz not null default now()
);
create index if not exists licenses_user on licenses (user_id);
create table if not exists license_pool (id serial primary key, product_id int not null references products on delete cascade, key text not null, license_id int references licenses on delete set null, unique (product_id, key));
create table if not exists activations (id serial primary key, license_id int not null references licenses on delete cascade, machine text not null, created_at timestamptz not null default now(), last_seen timestamptz not null default now(), unique (license_id, machine));
create table if not exists payouts (
  id serial primary key, seller_id int not null references sellers, amount int not null check (amount > 0),
  status text not null default 'requested' check (status in ('requested','paid','rejected')), destination text not null, reference text, note text,
  created_at timestamptz not null default now(), processed_at timestamptz
);
create table if not exists ledger (
  id serial primary key, seller_id int not null references sellers, kind text not null check (kind in ('sale','refund','payout','payout_reversal')),
  amount int not null, order_item_id int references order_items, payout_id int references payouts, available_at timestamptz not null default now(), created_at timestamptz not null default now()
);
create index if not exists ledger_seller on ledger (seller_id);
create unique index if not exists ledger_once_item on ledger (kind, order_item_id) where order_item_id is not null;
create unique index if not exists ledger_once_payout on ledger (kind, payout_id) where payout_id is not null;
create table if not exists reviews (
  id serial primary key, product_id int not null references products on delete cascade, user_id int not null references users on delete cascade,
  rating int not null check (rating between 1 and 5), title text not null default '', body text not null default '', reply text, hidden boolean not null default false,
  created_at timestamptz not null default now(), unique (product_id, user_id)
);
create table if not exists questions (
  id serial primary key, product_id int not null references products on delete cascade, user_id int not null references users on delete cascade,
  body text not null, answer text, answered_at timestamptz, created_at timestamptz not null default now()
);
create index if not exists questions_product on questions (product_id);
create table if not exists tickets (
  id serial primary key, user_id int not null references users on delete cascade, subject text not null, topic text not null default 'other',
  status text not null default 'open' check (status in ('open','answered','closed')), created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists ticket_messages (id serial primary key, ticket_id int not null references tickets on delete cascade, user_id int not null references users on delete cascade, body text not null, created_at timestamptz not null default now());
create table if not exists notifications (id serial primary key, user_id int not null references users on delete cascade, title text not null, body text not null default '', href text, read boolean not null default false, created_at timestamptz not null default now());
create index if not exists notifications_user on notifications (user_id, read);
create table if not exists settings (key text primary key, value text not null);
create table if not exists audit (id serial primary key, actor_id int references users on delete set null, action text not null, target text not null default '', detail text not null default '', created_at timestamptz not null default now());
create table if not exists webhook_events (id text primary key, type text not null, created_at timestamptz not null default now());

insert into settings (key, value) values
  ('seller_fee','99900'), ('commission_bps','150'), ('gst_bps','1800'), ('refund_days','7'), ('min_payout','50000'),
  ('auto_approve','0'), ('announcement',''), ('support_email','support@asdshop.example'), ('sales_paused','0')
on conflict do nothing;
insert into categories (slug, name, blurb, icon, hue, sort) values
  ('business','Business & ERP','Run the whole company','briefcase',18,1),
  ('accounting','Billing & GST','Invoices, books, returns','receipt',150,2),
  ('education','Education','Schools and coaching','school',210,3),
  ('trading','Trading & Finance','Screeners and journals','chart',95,4),
  ('developer','Developer Tools','Build and ship faster','code',255,5),
  ('design','Design & Video','Make it look right','palette',330,6),
  ('security','Security','Backups and protection','shield',190,7),
  ('restaurant','Shop & Restaurant','POS, tables, kitchens','store',40,8),
  ('utilities','Utilities','Small tools, big help','wrench',275,9)
on conflict do nothing;
alter table products add column if not exists deal_pct int not null default 0;
create extension if not exists pg_trgm;
-- Two makers may use the same key text, so keys are unique per product, not across the shop.
alter table licenses drop constraint if exists licenses_key_key;
create unique index if not exists licenses_product_key on licenses (product_id, key);

-- Made-to-order: the buyer describes the job and pays an advance, the maker delivers, the balance unlocks it.
alter table products add column if not exists custom boolean not null default true;
insert into settings (key, value) values ('advance_bps','1000') on conflict do nothing;
alter table orders drop constraint if exists orders_status_check;
alter table orders add constraint orders_status_check check (status in ('created','paid','failed','refunded','partial_refund','cancelled'));
alter table payments drop constraint if exists payments_purpose_check;
alter table payments add constraint payments_purpose_check check (purpose in ('order','seller_fee','advance','balance'));
alter table files add column if not exists user_id int references users on delete cascade;
alter table files drop constraint if exists files_kind_check;
alter table files add constraint files_kind_check check (kind in ('image','build','chat'));
create table if not exists projects (
  order_id int primary key references orders on delete cascade, seller_id int not null references sellers, brief text not null, need_by date, due_on date,
  stage text not null default 'advance_due' check (stage in ('advance_due','new','building','delivered','done','cancelled')),
  advance int not null, balance int not null, cancel_reason text,
  refund text not null default 'none' check (refund in ('none','due','sent','kept')), refund_id text,
  created_at timestamptz not null default now(), advance_paid_at timestamptz, updated_at timestamptz not null default now()
);
create index if not exists projects_seller on projects (seller_id, stage);
create table if not exists deliveries (
  id serial primary key, order_id int not null references orders on delete cascade, note text not null, preview_url text,
  file_id text references files on delete set null, url text, details text, created_at timestamptz not null default now()
);
create index if not exists deliveries_order on deliveries (order_id);
create table if not exists chats (
  id serial primary key, user_id int not null references users on delete cascade, seller_id int not null references sellers on delete cascade,
  product_id int not null references products on delete cascade, order_id int unique references orders on delete cascade,
  user_seen timestamptz not null default now(), seller_seen timestamptz not null default 'epoch', last_at timestamptz not null default now()
);
create unique index if not exists chats_ask on chats (user_id, product_id) where order_id is null;
create index if not exists chats_seller on chats (seller_id);
create table if not exists messages (
  id serial primary key, chat_id int not null references chats on delete cascade, user_id int not null references users on delete cascade,
  body text not null default '', file_id text references files on delete set null, created_at timestamptz not null default now()
);
create index if not exists messages_chat on messages (chat_id, id);
create index if not exists messages_file on messages (file_id) where file_id is not null;
