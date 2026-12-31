"use server"

import { shippingSchema, type ShippingInfo } from "@/lib/checkout"
import { recordPaidOrder } from "@/lib/orders"
import { stripe } from "@/lib/stripe"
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
    const result = await recordPaidOrder(sessionId, user.id)
    return "error" in result ? { error: result.error } : { success: true, orderId: result.orderId }
  } catch (error) {
    console.error("Create order error:", error)
    return { error: "Failed to process order. Refresh this page to try again." }
  }
}
