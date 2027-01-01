import assert from "node:assert/strict"
import { after, beforeEach, mock, test } from "node:test"

process.env.STRIPE_SECRET_KEY = "sk_test_placeholder"
process.env.STRIPE_WEBHOOK_SECRET = "whsec_only_used_in_tests"
process.env.SUPABASE_URL = "http://supabase.test"
process.env.SUPABASE_SERVICE_ROLE_KEY = "placeholder"

const paid = {
  id: "cs_test_1",
  payment_status: "paid",
  payment_intent: "pi_1",
  amount_total: 5998,
  metadata: { user_id: "user-1" },
  line_items: { data: [{ quantity: 2, price: { unit_amount: 2999, product: { name: "Tee", metadata: { product_id: "p-1" } } } }] },
}

let saved: Record<string, unknown>[] = []
let databaseWorks = true

mock.method(globalThis, "fetch", async (url: string | URL, init: RequestInit) => {
  assert.equal(String(url), "http://supabase.test/rest/v1/rpc/create_paid_order")
  if (!databaseWorks) return Response.json({ message: "down" }, { status: 503 })
  saved.push(JSON.parse(String(init.body)))
  return Response.json("order-1")
})
mock.method(console, "error", () => {})

const load = async () => {
  const { stripe } = await import("../lib/stripe")
  const { POST } = await import("../app/api/stripe/webhook/route")
  return { stripe, POST }
}

/** Sends an event the way Stripe does, signed with the shop's secret unless told otherwise. */
async function send(type: string, session: object, secret = "whsec_only_used_in_tests") {
  const { stripe, POST } = await load()
  mock.method(stripe.checkout.sessions, "retrieve", async () => session as never)
  const payload = JSON.stringify({ id: "evt_1", object: "event", type, data: { object: session } })
  const signature = stripe.webhooks.generateTestHeaderString({ payload, secret })
  return POST(
    new Request("http://shop.test/api/stripe/webhook", {
      method: "POST",
      body: payload,
      headers: { "stripe-signature": signature },
    }),
  )
}

beforeEach(() => {
  saved = []
  databaseWorks = true
})

after(() => mock.restoreAll())

test("a paid checkout is saved for the customer who paid", async () => {
  assert.equal((await send("checkout.session.completed", paid)).status, 200)
  assert.equal(saved.length, 1)
  assert.equal(saved[0].p_user_id, "user-1")
  assert.equal(saved[0].p_session_id, "cs_test_1")
  assert.equal(saved[0].p_total_in_cents, 5998)
})

test("a slow payment is saved when the money arrives, not before", async () => {
  assert.equal((await send("checkout.session.completed", { ...paid, payment_status: "unpaid" })).status, 200)
  assert.equal(saved.length, 0)
  assert.equal((await send("checkout.session.async_payment_succeeded", paid)).status, 200)
  assert.equal(saved.length, 1)
})

test("a request not signed by Stripe is refused", async () => {
  const { POST } = await load()
  assert.equal((await send("checkout.session.completed", paid, "whsec_someone_else")).status, 400)
  const unsigned = new Request("http://shop.test/api/stripe/webhook", { method: "POST", body: JSON.stringify(paid) })
  assert.equal((await POST(unsigned)).status, 400)
  assert.equal(saved.length, 0)
})

test("other events and other shops' checkouts are ignored", async () => {
  assert.equal((await send("customer.created", paid)).status, 200)
  assert.equal((await send("checkout.session.completed", { ...paid, metadata: {} })).status, 200)
  assert.equal(saved.length, 0)
})

test("Stripe is asked to try again when the order cannot be saved", async () => {
  databaseWorks = false
  assert.equal((await send("checkout.session.completed", paid)).status, 500)
})
