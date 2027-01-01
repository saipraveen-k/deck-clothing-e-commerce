import type Stripe from "stripe"
import { recordPaidOrder } from "@/lib/orders"
import { stripe } from "@/lib/stripe"

/**
 * Stripe calls this after every payment, so an order is saved even when the
 * customer closes the tab before the success page opens.
 */
export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET

  if (!secret) {
    console.error("STRIPE_WEBHOOK_SECRET is not set, so Stripe's payment notices cannot be checked")
    return new Response("Webhook is not set up", { status: 500 })
  }

  let event: Stripe.Event
  try {
    event = stripe.webhooks.constructEvent(
      await request.text(),
      request.headers.get("stripe-signature") ?? "",
      secret,
    )
  } catch {
    return new Response("Invalid signature", { status: 400 })
  }

  if (event.type !== "checkout.session.completed" && event.type !== "checkout.session.async_payment_succeeded") {
    return new Response("Ignored")
  }

  const { id, metadata, payment_status } = event.data.object

  // Slow payment methods complete the checkout first and pay later, with a second event.
  // A checkout without a user did not come from this shop.
  if (payment_status !== "paid" || !metadata?.user_id) {
    return new Response("Ignored")
  }

  try {
    const result = await recordPaidOrder(id, metadata.user_id)
    if ("orderId" in result) return new Response("Recorded")
    console.error("Webhook order error:", id, result.error)
  } catch (error) {
    console.error("Webhook order error:", id, error)
  }

  // Any error status makes Stripe send the event again later
  return new Response("Order not saved", { status: 500 })
}
