# DECK Clothing — Bold Streetwear Store

A full e-commerce storefront for a streetwear brand: browse the shop, open product pages, manage a cart, check out with Stripe and track orders. An admin area handles the product catalogue.

## Features

| Area | Routes | What it does |
|---|---|---|
| Storefront | `/`, `/shop`, `/products/[slug]` | Home page, a filterable shop and product detail pages |
| Cart and checkout | `/cart`, `/checkout`, `/checkout/success` | Persistent cart and Stripe checkout |
| Accounts | `/auth/login`, `/auth/signup`, `/dashboard` | Supabase Auth with a customer dashboard and order history |
| Admin | `/admin`, `/admin/products` | Role-protected product management |

## Tech stack

- **Framework:** Next.js 16 (App Router), React, TypeScript
- **UI:** Tailwind CSS, shadcn/ui, Recharts
- **Backend:** Supabase (PostgreSQL, Auth, row-level security), called only from server actions via `@supabase/ssr`
- **Payments:** Stripe

## Database

The SQL scripts in [`scripts/`](scripts) create everything in order:

1. `001_create_tables.sql`: `categories`, `products`, `profiles`, `cart_items`, `orders`, `order_items`
2. `002_seed_data.sql`: sample categories and products
3. `003_create_profile_trigger.sql`: creates a profile for every new user
4. `004_admin_roles.sql`: `admin_users` and admin policies

## Getting started

```bash
npm install
npm run dev          # http://localhost:3000
```

Create a Supabase project, run the four SQL scripts in its SQL editor, then add a `.env.local`:

```env
SUPABASE_URL=https://<your-project>.supabase.co
SUPABASE_ANON_KEY=<your-anon-key>
STRIPE_SECRET_KEY=sk_test_...
NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL=http://localhost:3000/dashboard
```

Use a Stripe **test** key during development.
