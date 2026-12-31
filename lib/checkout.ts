import type Stripe from "stripe"
import { z } from "zod"

const field = z.string().trim().min(1).max(200)

export const shippingSchema = z.object({
  firstName: field,
  lastName: field,
  email: field.email(),
  address: field,
  city: field,
  state: field,
  zip: field,
  country: field,
})

export type ShippingInfo = z.infer<typeof shippingSchema>

export interface PaidOrder {
  userId: string
  sessionId: string
  paymentIntentId: string | null
  totalInCents: number
  shippingAddress: ShippingInfo | null
  items: { product_id: string | null; product_name: string; quantity: number; price_in_cents: number }[]
}

/**
 * Builds the order from what Stripe says was paid for, never from the current cart:
 * the cart can change between paying and opening the success page.
 */
export function orderFromSession(
  session: Stripe.Checkout.Session,
  userId: string,
): { order: PaidOrder } | { error: string } {
  if (session.metadata?.user_id !== userId) {
    return { error: "This checkout belongs to another account" }
  }
  if (session.payment_status !== "paid") {
    return { error: "Payment not completed" }
  }

  const items = (session.line_items?.data ?? []).map((line) => {
    const product = line.price?.product
    const details = product && typeof product === "object" && !product.deleted ? product : null
    return {
      product_id: details?.metadata.product_id ?? null,
      product_name: details?.name ?? line.description ?? "Product",
      quantity: line.quantity ?? 1,
      price_in_cents: line.price?.unit_amount ?? 0,
    }
  })

  if (items.length === 0) {
    return { error: "This checkout has no items" }
  }

  const { user_id: _userId, ...address } = session.metadata
  const shipping = shippingSchema.safeParse(address)

  return {
    order: {
      userId,
      sessionId: session.id,
      paymentIntentId:
        typeof session.payment_intent === "string" ? session.payment_intent : (session.payment_intent?.id ?? null),
      totalInCents: session.amount_total ?? items.reduce((sum, i) => sum + i.price_in_cents * i.quantity, 0),
      shippingAddress: shipping.success ? shipping.data : null,
      items,
    },
  }
}
