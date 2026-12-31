import assert from "node:assert/strict"
import { test } from "node:test"
import type Stripe from "stripe"
import { orderFromSession, shippingSchema } from "../lib/checkout"

const shipping = {
  firstName: "Asha",
  lastName: "Rao",
  email: "asha@example.com",
  address: "1 Test Street",
  city: "Kakinada",
  state: "AP",
  zip: "533001",
  country: "India",
}

function session(overrides: Record<string, unknown> = {}) {
  return {
    id: "cs_test_1",
    payment_status: "paid",
    payment_intent: "pi_1",
    amount_total: 5998,
    metadata: { user_id: "user-1", ...shipping },
    line_items: {
      data: [
        {
          quantity: 2,
          price: { unit_amount: 2999, product: { name: "Classic Deck Tee", metadata: { product_id: "p-1" } } },
        },
      ],
    },
    ...overrides,
  } as unknown as Stripe.Checkout.Session
}

test("builds the order from what was paid for", () => {
  const result = orderFromSession(session(), "user-1")
  assert.ok("order" in result)
  assert.equal(result.order.totalInCents, 5998)
  assert.deepEqual(result.order.shippingAddress, shipping)
  assert.deepEqual(result.order.items, [
    { product_id: "p-1", product_name: "Classic Deck Tee", quantity: 2, price_in_cents: 2999 },
  ])
})

test("refuses another customer's checkout", () => {
  assert.ok("error" in orderFromSession(session(), "user-2"))
})

test("refuses an unpaid checkout", () => {
  assert.ok("error" in orderFromSession(session({ payment_status: "unpaid" }), "user-1"))
})

test("refuses a checkout without items", () => {
  assert.ok("error" in orderFromSession(session({ line_items: { data: [] } }), "user-1"))
})

test("shipping details must be complete", () => {
  assert.equal(shippingSchema.safeParse(shipping).success, true)
  assert.equal(shippingSchema.safeParse({ ...shipping, address: "  " }).success, false)
  assert.equal(shippingSchema.safeParse({ ...shipping, email: "nope" }).success, false)
})
