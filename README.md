# Stoks — Admin inventory & shipping

Admin-only web app for small businesses: products, packages, suppliers, order calendar, and a shop **preview**.

## Stack

- **Next.js** (App Router) + TypeScript + Tailwind
- **Supabase** — Auth + Postgres + Storage
- **Vercel** — hosting (optional)

## Features

- Email/password **admin login** (no in-app signup)
- Products (cost, sell price, multi-image, supplier)
- Packages with automatic cost/price
- Suppliers
- **Calendar** — schedule ship-to-customer days with person, location, packages/products
- **Orders** — fulfillment status, shipping fields
- Dashboard — shipping today / overdue / unscheduled + profit (excludes preview orders)
- Shop **preview** (admin only) — test orders marked `is_preview`

## 1. Create a Supabase project

1. Sign up at [supabase.com](https://supabase.com) and create a project.
2. **Project Settings → API**: copy Project URL and `anon` key.
3. **Authentication → Providers → Email**: enable Email, turn **Confirm email OFF**.
4. **Authentication → Providers → Email**: turn **Allow new users to sign up OFF** (create admins only in the dashboard).
5. **Authentication → Users → Add user**: create your admin email + password.

## 2. Database setup

In **SQL Editor**, run in order:

1. [`supabase/schema.sql`](supabase/schema.sql) — products, packages, sales, storage bucket  
   **Warning:** this script drops and recreates core tables. Use only on a fresh project.
2. [`supabase/add-dropshipping.sql`](supabase/add-dropshipping.sql) — suppliers, orders, order items (includes ship date, location, product lines, source/preview on fresh installs)
3. If the project already existed before calendar/shipping work, also run:
   - [`supabase/add-order-shipping-calendar.sql`](supabase/add-order-shipping-calendar.sql)
   - [`supabase/add-order-product-lines.sql`](supabase/add-order-product-lines.sql)
   - [`supabase/add-order-source-preview.sql`](supabase/add-order-source-preview.sql)
4. For multi-image products on older DBs: [`supabase/add-product-multi-images.sql`](supabase/add-product-multi-images.sql)
5. **Required for security:** [`supabase/lock-down-rls.sql`](supabase/lock-down-rls.sql) — authenticated-only table access; public image read; authenticated image writes

## 3. Run locally

```bash
cp .env.example .env.local
# Fill NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY

npm install
npm run dev
```

Open the URL Next prints, then sign in at `/login`.

## 4. Deploy (Vercel)

1. Import the GitHub repo (or connect the existing project).
2. **Settings → Environment Variables** — add for Production (and Preview if you use it):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
3. Redeploy after saving env vars (Deployments → … → Redeploy).
4. **Settings → Deployment Protection**: turn off protection for Production (or use a public production domain). Preview URLs like `*-yazanmuala.vercel.app` often require Vercel login when protection is on.
5. In Supabase → **Authentication → URL Configuration**, set Site URL to your Vercel production URL and add it under Redirect URLs.

## Scripts

| Command         | Description              |
| --------------- | ------------------------ |
| `npm run dev`   | Local development server |
| `npm run build` | Production build         |
| `npm run start` | Run production build     |
| `npm run lint`  | ESLint                   |

## Notes

- Prefer **Calendar / Orders** for real shipments. The `/sales` page is a hidden manual quantity log and does not feed the dashboard.
- Shop preview orders set `source=shop` and `is_preview=true`.
- Login alone is not enough without `lock-down-rls.sql` — the anon key is public in the browser.
