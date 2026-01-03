"use server"

import { stripe } from "@/lib/stripe"
import { createClient } from "@/lib/supabase/server"

export async function createCheckoutSession() {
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
        image_url
      )
    `,
    )
    .eq("user_id", user.id)

  if (!cartItems || cartItems.length === 0) {
    return { error: "Your cart is empty" }
  }

  // Create line items for Stripe
  const lineItems = cartItems.map((item) => ({
    price_data: {
      currency: "usd",
      product_data: {
        name: item.products?.name || "Product",
      },
      unit_amount: item.products?.price_in_cents || 0,
    },
    quantity: item.quantity,
  }))

  try {
    const session = await stripe.checkout.sessions.create({
      ui_mode: "embedded",
      redirect_on_completion: "never",
      line_items: lineItems,
      mode: "payment",
      metadata: {
        user_id: user.id,
      },
    })

    return { clientSecret: session.client_secret }
  } catch (error) {
    console.error("[v0] Stripe checkout session error:", error)
    return { error: "Failed to create checkout session" }
  }
}

export async function getCheckoutSession(sessionId: string) {
  try {
    const session = await stripe.checkout.sessions.retrieve(sessionId)
    return { session }
  } catch (error) {
    console.error("[v0] Failed to retrieve checkout session:", error)
    return { error: "Failed to retrieve checkout session" }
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
    // Retrieve the session to get payment details
    const session = await stripe.checkout.sessions.retrieve(sessionId)

    if (session.payment_status !== "paid") {
      return { error: "Payment not completed" }
    }

    // Fetch cart items
    const { data: cartItems } = await supabase
      .from("cart_items")
      .select(
        `
        *,
        products (
          id,
          name,
          price_in_cents
        )
      `,
      )
      .eq("user_id", user.id)

    if (!cartItems || cartItems.length === 0) {
      return { error: "Cart is empty" }
    }

    // Calculate total
    const totalAmount = cartItems.reduce((acc, item) => acc + (item.products?.price_in_cents || 0) * item.quantity, 0)

    // Create order
    const { data: order, error: orderError } = await supabase
      .from("orders")
      .insert({
        user_id: user.id,
        total_amount_in_cents: totalAmount,
        status: "completed",
        stripe_payment_intent_id: session.payment_intent as string,
      })
      .select()
      .single()

    if (orderError) {
      console.error("[v0] Order creation error:", orderError)
      return { error: "Failed to create order" }
    }

    // Create order items
    const orderItems = cartItems.map((item) => ({
      order_id: order.id,
      product_id: item.products?.id,
      quantity: item.quantity,
      price_in_cents: item.products?.price_in_cents || 0,
    }))

    const { error: orderItemsError } = await supabase.from("order_items").insert(orderItems)

    if (orderItemsError) {
      console.error("[v0] Order items creation error:", orderItemsError)
      return { error: "Failed to create order items" }
    }

    // Clear cart
    const { error: clearCartError } = await supabase.from("cart_items").delete().eq("user_id", user.id)

    if (clearCartError) {
      console.error("[v0] Clear cart error:", clearCartError)
    }

    return { success: true, orderId: order.id }
  } catch (error) {
    console.error("[v0] Create order error:", error)
    return { error: "Failed to process order" }
  }
}
