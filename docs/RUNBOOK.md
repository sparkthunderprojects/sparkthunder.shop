# Spark Merchant runbook: backups, restore, and when something goes wrong

Plain steps for the owner. Nothing here needs a developer unless a step says so.

## 1. What holds what

| Thing | Where it lives | Backed up by |
|---|---|---|
| Products, orders, customers' emails, gift cards, discount codes, refunds, audit log, every store's settings | Supabase Postgres | Supabase (see 2) plus your own dump (see 3) |
| Product photos and uploads | Supabase Storage bucket `product-images` | Not covered by database backups: see 4 |
| Card payments, payouts, Stripe's own refund records | Stripe | Stripe keeps these; export from the Stripe dashboard if needed |
| Sent emails | Resend | Resend's logs (limited retention) |
| The code | GitHub (`sparkthunderprojects/sparkthunder.shop`) | GitHub |
| Secrets (Stripe keys, Resend key, service role key) | Host environment variables and the `store_secrets` table | You: keep a copy in a password manager |

## 2. Turn on Supabase backups (do this once, now)

1. Supabase dashboard, your project, **Database, Backups**.
2. On a paid plan daily backups are on automatically. Switch on **Point in time recovery** if offered: it lets you restore to any minute, which matters for a shop taking orders.
3. The free plan has no backups. Do not run a live shop on it.

## 3. Your own copy (monthly, and before any big change)

Needs `pg_dump` (PostgreSQL client) and the database connection string from Supabase: **Project settings, Database, Connection string (URI)**.

```bash
export DATABASE_URL='postgresql://postgres:YOUR-PASSWORD@db.xxxx.supabase.co:5432/postgres'
./scripts/backup.sh
```

This writes `backups/spark-YYYY-MM-DD-HHMM.sql.gz`. It contains customers' personal data: keep it encrypted and private (for example in an encrypted drive), never in the repository, never in a public place. The `backups/` folder is already ignored by git.

## 4. Product photos

Photos live in the Supabase Storage bucket `product-images`. Database backups do not include the files. Either:
- keep the originals of everything you upload (recommended and simplest), or
- download the bucket occasionally with the Supabase CLI (`supabase storage cp`, see the Supabase docs for the current syntax).

## 5. Restoring

Restoring replaces data, so do it on a **new, empty Supabase project first** to check the backup is good, and only then decide about production.

From a Supabase backup: dashboard, **Database, Backups**, pick the time, **Restore**. (Point in time recovery: choose the minute just before things went wrong.) Orders placed after that moment are lost from the database, but Stripe still has the payments: compare the Stripe payments list with the Orders page and finish any missing orders by hand.

From your own dump:

```bash
gunzip -c backups/spark-2026-01-01-0900.sql.gz | psql "$NEW_DATABASE_URL"
```

After any restore: open `/admin`, check Orders, Products and one gift card, place a test order on a staging store, and check the Stripe webhook still points at the live site.

## 6. Practise it (quarterly)

A backup nobody has restored is a hope, not a backup. Once a quarter: restore the latest dump into a throwaway Supabase project, open the admin against it, and confirm the product count and the latest order match. Write the date below.

Restore drills done: (none yet)

## 7. If something goes wrong

**The shop shows errors after a deploy.** Roll back in your host (Bolt, Vercel or Netlify: redeploy the previous version). Code is separate from data, so a rollback is safe. If the new version needed new SQL, the old version still works: the SQL in `supabase/admin.sql` only adds things.

**Orders paid but not appearing / half finished.** Open the order: a yellow box "This order has not finished processing" has a **Finish processing** button. It only does the steps still missing (stock, gift cards, points, email), so it is safe to press. If an order is missing entirely, find the payment in Stripe, then in Stripe open the webhook and **resend** the `checkout.session.completed` event. The shop will create it once.

**A refund shows "unfinished".** Press **Retry** on it. If Stripe already refunded, it will not refund twice.

**Someone else may have your admin password or a key.** Change the Supabase user password, rotate the Stripe secret key and Resend key (then paste the new ones into Shipping and payments for that store), and look at **Activity log** for anything you did not do. Rotate `SUPABASE_SERVICE_ROLE_KEY` in Supabase (Project settings, API) and update the host.

**Locked out of the admin.** Sign in with Google or reset the password in Supabase Authentication. A user needs a row in `admin_users` (owner) or `store_admins` (one store).

**Site down.** Check the host's status page, then Supabase's status page, then Stripe's. The storefront needs Supabase; payments need Stripe; if only Resend is down, orders still complete and the confirmation emails fail (the order shows the problem, and the email can be re-sent from the order).

## 8. Environment variables

Required in production: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (or `SPARK_SERVICE_KEY` where the host forbids the SUPABASE_ prefix), `NEXT_PUBLIC_SITE_URL`.
Per store (set in admin, Shipping and payments, and stored in the database): Stripe secret and webhook secret, Resend key and from address. The `STRIPE_*`, `RESEND_API_KEY` and `EMAIL_FROM` variables are the fallback for the default store.
Optional: `PLATFORM_HOSTS` (extra host names that count as this platform rather than a store), `REVALIDATE_SECRET`, `INDEXNOW_KEY`, `NEXT_PUBLIC_GA_ID`, `NEXT_PUBLIC_META_PIXEL_ID`, `SPARK_CSP` (`report-only` or `off` for the security policy).
Never set `SPARKTHUNDER_DEMO` in production: it replaces the database with a fake one.

## Printify (print on demand)
- Connect under Admin > Printify: paste the API token (Printify: Account > Connections > API tokens), press Connect, import products, then Connect tracking from the live site.
- Paid orders containing Printify products are created at Printify (external id = our order number) and sent to production automatically. Repeats are safe.
- If an order shows "Sending the order to Printify" under attention, fix the cause (address, product removed at Printify) and press Finish processing on the order. It resumes without creating a second Printify order.
- A full refund tries to cancel the Printify order. Printify only allows that before production starts; if it refuses, the order is flagged "needs attention" so you cancel it in the Printify dashboard.
- Prices come from Printify. After changing a price or switching options on/off there, press Import / refresh. Edited wording is kept.

## Scheduled emails (basket reminders and review requests)
- Set `CRON_SECRET` (a long random string) on the host, and add the same value as a GitHub Actions secret named `CRON_SECRET`. Add a GitHub Actions variable `CRON_URLS` with your store addresses, comma separated. The "Scheduled emails" workflow then runs every 30 minutes.
- Basket reminders go only to people who ticked the consent box in their basket: one email, at least an hour later, never if they have ordered since or unsubscribed. Saved baskets are deleted after 30 days.
- Review requests go once per shipped order, 7 to 30 days after dispatch.
- Every one of these emails has an unsubscribe link (no login needed). Order and shipping emails are not affected.
- Run the workflow by hand from the GitHub Actions tab to test.

## Caching (CDN)
Pages that look the same to every visitor (home, shop, product, category, franchise, collection and the standing legal pages) are sent with `Cache-Control: public, max-age=0, s-maxage=30, stale-while-revalidate=120`. A CDN in front of the site may keep them for 30 seconds, so a busy store's pages are served from the CDN, not rendered again for every visitor. Browsers always re-check (max-age=0).
- The basket, checkout, account, search and admin are never cacheable (`private, no-store`).
- An edit in the admin reaches shoppers within about 30 seconds. A 404 for a page that did not exist yet can also linger for that long.
- The cache must key on the full web address including the domain (CDNs do this by default). Do not configure a cache that ignores the host: stores would see each other's pages.
- `scripts/cache-check.mjs` (run in CI) proves public pages are identical for every visitor, set no cookies, and that private pages are never cacheable. If you add a page that reads a cookie or depends on the visitor, do not add it to `src/lib/cache-policy.ts`.
- To turn caching off for everything, empty `CACHEABLE_SOURCES` in `src/lib/cache-policy.ts`.
- Cloudflare does not cache a Worker's own responses, so `edge-worker.mjs` (the Worker entry in `wrangler.jsonc`) wraps the site with `src/edge/page-cache.mjs`. It keeps a page only when the page itself says `public` with an `s-maxage`, keys on the full address (domain included), and lets preview, admin, basket, account, search and page-data (RSC) requests straight through. Look at the `x-edge-cache` response header: `MISS`, `HIT` or `STALE`. To switch it off, set `"main": ".open-next/worker.js"` in `wrangler.jsonc` and redeploy.

## Elixir Points (cross-brand rewards)

The basket shows how many Elixir Points an order would earn, and paid orders add points to the buyer's Elixir balance (matched by email). Refunds take them back in proportion.

- Switch it on by adding a secret named `ELIXIR_BRAND_KEY` on the host. The value is the Sparkthunder Shop key (starts `elx_`), created in the Elixir dashboard under Brands & Keys. Publish again after adding it. Without the key nothing is sent.
- Optional: `ELIXIR_SUPABASE_URL` and `ELIXIR_SUPABASE_ANON_KEY` point at a different Elixir project (the defaults are the My Sparkthunder project).
- A failure at Elixir never stops an order. The order finishes, the customer is emailed, and the order carries a note starting "Elixir Points could not be added" so the points can be added from the Elixir dashboard.
- Points are whole pounds of products after discount; gift cards and delivery earn nothing. Each order number is counted once, so repeats cannot double count.

## Automatic deploys (Cloudflare Workers Builds)

Every push to `main` deploys by itself once the repo is connected in Cloudflare (one-time setup):

1. Cloudflare dashboard > Workers & Pages > `sparkthunder-shop` > Settings > Builds > Connect, pick GitHub repo `sparkthunderprojects/sparkthunder.shop`, production branch `main`.
2. Build command `npx opennextjs-cloudflare build`, deploy command `npx opennextjs-cloudflare deploy`, root directory `/`.
3. Under Build variables add the `NEXT_PUBLIC_*` values (they are baked in at build time), at least `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` and `NEXT_PUBLIC_SITE_URL`. Do not set `SPARKTHUNDER_DEMO`.
4. Save, then push or press "Retry build". Each push after that builds and goes live in a few minutes (see Deployments).
