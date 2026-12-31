import "server-only"

import { orderFromSession } from "@/lib/checkout"
import { stripe } from "@/lib/stripe"
import { createAdminClient } from "@/lib/supabase/admin"

/** Records what Stripe says was paid for. Safe to call twice: the second call returns the first order. */
export async function recordPaidOrder(
  sessionId: string,
  userId: string,
): Promise<{ orderId: string } | { error: string }> {
  const session = await stripe.checkout.sessions.retrieve(sessionId, {
    expand: ["line_items.data.price.product"],
  })

  const result = orderFromSession(session, userId)

  if ("error" in result) {
    return result
  }

  const { order } = result
  const { data: orderId, error } = await createAdminClient().rpc("create_paid_order", {
    p_user_id: order.userId,
    p_session_id: order.sessionId,
    p_payment_intent_id: order.paymentIntentId,
    p_total_in_cents: order.totalInCents,
    p_shipping_address: order.shippingAddress,
    p_items: order.items,
  })

  if (error || !orderId) {
    console.error("Order creation error:", error)
    return { error: "Your payment went through, but the order was not saved. Refresh this page to try again." }
  }

  return { orderId: orderId as string }
}
