# DECK Clothing — Bold Streetwear Store

A full e-commerce storefront for a streetwear brand: browse the shop, open product pages, manage a cart, check out with Stripe and track orders. An admin area handles the product catalogue.

## Features

| Area | Routes | What it does |
|---|---|---|
| Storefront | `/`, `/shop`, `/products/[slug]` | Home page, a filterable shop and product detail pages |
| Cart and checkout | `/cart`, `/checkout`, `/checkout/success` | Persistent cart and Stripe checkout |
| Accounts | `/auth/login`, `/auth/signup`, `/dashboard` | Supabase Auth with a customer dashboard and order history |
| Admin | `/admin`, `/admin/products` | Revenue and recent orders, plus adding, editing and deleting products |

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
5. `005_secure_orders_and_admin.sql`: fixes the admin policies and lets only the server record paid orders

To make someone an admin, add their user ID to `admin_users` in the SQL editor.

## How an order is recorded

After payment, the server asks Stripe what was paid for and saves exactly that, through a database function only the server can call. Customers cannot write orders themselves, and opening the success page twice does not create a second order.

If a customer closes the tab before the success page opens, Stripe still tells the shop about the payment through `/api/stripe/webhook`, which calls the same function. Whichever arrives first saves the order. If saving fails, Stripe tries again later.

## Getting started

```bash
pnpm install
pnpm dev              # http://localhost:3000
```

Create a Supabase project, run the five SQL scripts in its SQL editor, then copy `.env.example` to `.env.local` and fill it in:

```env
SUPABASE_URL=https://<your-project>.supabase.co
SUPABASE_ANON_KEY=<your-anon-key>
SUPABASE_SERVICE_ROLE_KEY=<your-service-role-key>   # server only, never expose it
STRIPE_SECRET_KEY=sk_test_...
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...                     # see "Stripe webhook"
NEXT_PUBLIC_DEV_SUPABASE_REDIRECT_URL=http://localhost:3000/dashboard
```

Use Stripe **test** keys during development.

### Stripe webhook

On a hosted shop, add a webhook in Stripe with the address `https://<your-shop>/api/stripe/webhook` and these two events, then set its signing secret as `STRIPE_WEBHOOK_SECRET`:

- `checkout.session.completed`
- `checkout.session.async_payment_succeeded`

On your own computer, the Stripe CLI forwards the events and prints a secret to use:

```bash
stripe listen --forward-to localhost:3000/api/stripe/webhook
```

## Tests

```bash
pnpm test            # checkout rules, the webhook, and the SQL scripts on an in-memory PostgreSQL
pnpm lint
pnpm typecheck
```
