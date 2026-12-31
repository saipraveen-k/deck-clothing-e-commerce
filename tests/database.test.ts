import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { before, test } from "node:test"
import { PGlite } from "@electric-sql/pglite"
import { uuid_ossp } from "@electric-sql/pglite/contrib/uuid_ossp"

// Runs the SQL scripts on an in-memory PostgreSQL and checks who can do what.

const ALICE = "00000000-0000-0000-0000-00000000000a"
const BOB = "00000000-0000-0000-0000-00000000000b"
const ADMIN = "00000000-0000-0000-0000-0000000000ad"

const db = new PGlite({ extensions: { uuid_ossp } })
let tee = ""

/** Runs a query the way Supabase does for a signed-in user. */
async function as<T>(role: string, userId: string, sql: string, params: unknown[] = []) {
  return db.transaction(async (tx) => {
    await tx.query("SELECT set_config('test.uid', $1, true)", [userId])
    await tx.exec(`SET LOCAL ROLE ${role}`)
    return (await tx.query<T>(sql, params)).rows
  })
}

function payOrder(role: string, userId: string, sessionId: string) {
  return as<{ id: string }>(role, userId, "SELECT public.create_paid_order($1, $2, 'pi_1', 5998, $3, $4) AS id", [
    userId,
    sessionId,
    JSON.stringify({ city: "Kakinada" }),
    JSON.stringify([{ product_id: tee, product_name: "Classic Deck Tee", quantity: 2, price_in_cents: 2999 }]),
  ])
}

before(async () => {
  // The parts of Supabase the scripts rely on
  await db.exec(`
    CREATE ROLE anon; CREATE ROLE authenticated; CREATE ROLE service_role BYPASSRLS;
    CREATE SCHEMA auth;
    CREATE TABLE auth.users (id UUID PRIMARY KEY, email TEXT, raw_user_meta_data JSONB);
    CREATE FUNCTION auth.uid() RETURNS UUID LANGUAGE sql STABLE
      AS $$ SELECT NULLIF(current_setting('test.uid', true), '')::uuid $$;
    GRANT USAGE ON SCHEMA auth TO anon, authenticated, service_role;
    ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ALL ON TABLES TO anon, authenticated, service_role;
    ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT EXECUTE ON FUNCTIONS TO anon, authenticated, service_role;
  `)

  const scripts = [
    "001_create_tables",
    "002_seed_data",
    "003_create_profile_trigger",
    "004_admin_roles",
    "005_secure_orders_and_admin",
    "005_secure_orders_and_admin", // must be safe to run twice
  ]
  for (const name of scripts) {
    await db.exec(readFileSync(`scripts/${name}.sql`, "utf8"))
  }

  await db.query("INSERT INTO auth.users (id, email) VALUES ($1, 'a@x.test'), ($2, 'b@x.test'), ($3, 'admin@x.test')", [
    ALICE,
    BOB,
    ADMIN,
  ])
  await db.query("INSERT INTO public.admin_users (id) VALUES ($1)", [ADMIN])
  tee = (await db.query<{ id: string }>("SELECT id FROM public.products WHERE slug = 'classic-deck-tee'")).rows[0].id
})

test("a customer cannot write an order without paying", async () => {
  await assert.rejects(
    as("authenticated", ALICE, "INSERT INTO public.orders (user_id, total_amount_in_cents, status) VALUES ($1, 1, 'completed')", [ALICE]),
    /row-level security/,
  )
  await assert.rejects(payOrder("authenticated", ALICE, "cs_forged"), /permission denied/)
})

test("a paid order saves its items, empties the cart and lowers the stock", async () => {
  await as("authenticated", ALICE, "INSERT INTO public.cart_items (user_id, product_id, quantity) VALUES ($1, $2, 2)", [ALICE, tee])
  await payOrder("service_role", ALICE, "cs_1")

  const items = await as<{ quantity: number }>("authenticated", ALICE, "SELECT quantity FROM public.order_items")
  assert.deepEqual(items, [{ quantity: 2 }])
  assert.equal((await as("authenticated", ALICE, "SELECT id FROM public.cart_items")).length, 0)
  const [{ stock }] = await as<{ stock: number }>("anon", "", "SELECT stock_quantity AS stock FROM public.products WHERE id = $1", [tee])
  assert.equal(stock, 48)
})

test("using the same checkout twice returns the first order", async () => {
  const [again] = await payOrder("service_role", ALICE, "cs_1")
  const orders = await as<{ id: string }>("authenticated", ALICE, "SELECT id FROM public.orders")
  assert.deepEqual(orders, [again])
})

test("customers see only their own orders, admins see all", async () => {
  assert.equal((await as("authenticated", BOB, "SELECT id FROM public.orders")).length, 0)
  assert.equal((await as("authenticated", ADMIN, "SELECT id FROM public.orders")).length, 1)
  assert.equal((await as("authenticated", ADMIN, "SELECT id FROM public.profiles")).length, 3)
  assert.equal((await as("authenticated", BOB, "SELECT id FROM public.profiles")).length, 1)
})

test("only admins can change products, and nobody can make themselves one", async () => {
  await as("authenticated", BOB, "UPDATE public.products SET price_in_cents = 1 WHERE id = $1", [tee])
  const [{ price }] = await as<{ price: number }>("anon", "", "SELECT price_in_cents AS price FROM public.products WHERE id = $1", [tee])
  assert.equal(price, 2999)
  await assert.rejects(as("authenticated", BOB, "INSERT INTO public.admin_users (id) VALUES ($1)", [BOB]), /row-level security/)
})

test("deleting a product keeps it in past orders", async () => {
  await as("authenticated", ADMIN, "DELETE FROM public.products WHERE id = $1", [tee])
  const items = await as("authenticated", ALICE, "SELECT product_id, product_name FROM public.order_items")
  assert.deepEqual(items, [{ product_id: null, product_name: "Classic Deck Tee" }])
})

test("a cart cannot hold a negative quantity", async () => {
  await assert.rejects(
    as("authenticated", BOB, "INSERT INTO public.cart_items (user_id, product_id, quantity) SELECT $1, id, -1 FROM public.products LIMIT 1", [BOB]),
    /cart_items_quantity_positive/,
  )
})
