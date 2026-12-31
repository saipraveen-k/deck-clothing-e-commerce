"use server"

import { orderFromSession, shippingSchema, type ShippingInfo } from "@/lib/checkout"
import { stripe } from "@/lib/stripe"
import { createAdminClient } from "@/lib/supabase/admin"
import { createClient } from "@/lib/supabase/server"

export async function createCheckoutSession(shippingInfo: ShippingInfo) {
  const shipping = shippingSchema.safeParse(shippingInfo)

  if (!shipping.success) {
    return { error: "Please check your shipping details" }
  }

  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { error: "You must be logged in to checkout" }
  }

  // Fetch cart items with product details
  const { data: cartItems } = await supabase
    .from("cart_items")
    .select(
      `
      *,
      products (
        id,
        name,
        price_in_cents,
        stock_quantity
      )
    `,
    )
    .eq("user_id", user.id)

  if (!cartItems || cartItems.length === 0) {
    return { error: "Your cart is empty" }
  }

  for (const item of cartItems) {
    if (!item.products) {
      return { error: "An item in your cart is no longer sold. Remove it to continue." }
    }
    if (item.quantity > item.products.stock_quantity) {
      return { error: `Only ${item.products.stock_quantity} of ${item.products.name} left in stock` }
    }
  }

  // Create line items for Stripe
  const lineItems = cartItems.map((item) => ({
    price_data: {
      currency: "usd",
      product_data: {
        name: item.products.name,
        metadata: { product_id: item.products.id },
      },
      unit_amount: item.products.price_in_cents,
    },
    quantity: item.quantity,
  }))

  try {
    const session = await stripe.checkout.sessions.create({
      ui_mode: "embedded",
      redirect_on_completion: "never",
      line_items: lineItems,
      mode: "payment",
      customer_email: shipping.data.email,
      metadata: {
        user_id: user.id,
        ...shipping.data,
      },
    })

    return { clientSecret: session.client_secret, sessionId: session.id }
  } catch (error) {
    console.error("Stripe checkout session error:", error)
    return { error: "Failed to create checkout session" }
  }
}

export async function createOrder(sessionId: string) {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return { error: "You must be logged in" }
  }

  try {
    const session = await stripe.checkout.sessions.retrieve(sessionId, {
      expand: ["line_items.data.price.product"],
    })

    const result = orderFromSession(session, user.id)

    if ("error" in result) {
      return { error: result.error }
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

    return { success: true, orderId: orderId as string }
  } catch (error) {
    console.error("Create order error:", error)
    return { error: "Failed to process order. Refresh this page to try again." }
  }
}
