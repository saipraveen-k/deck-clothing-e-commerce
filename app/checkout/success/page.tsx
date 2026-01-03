"use client"

import { useEffect, useState } from "react"
import { useSearchParams, useRouter } from "next/navigation"
import Link from "next/link"
import { CheckCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { createOrder } from "@/lib/actions/stripe"

export default function CheckoutSuccessPage() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const [isProcessing, setIsProcessing] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [orderId, setOrderId] = useState<string | null>(null)

  useEffect(() => {
    const sessionId = searchParams.get("session_id")

    if (!sessionId) {
      setError("No session ID found")
      setIsProcessing(false)
      return
    }

    // Create order from completed session
    createOrder(sessionId).then((result) => {
      if (result.error) {
        setError(result.error)
      } else if (result.orderId) {
        setOrderId(result.orderId)
      }
      setIsProcessing(false)
    })
  }, [searchParams])

  if (isProcessing) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <p className="text-lg">Processing your order...</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center max-w-md">
          <h1 className="text-3xl font-bold mb-4">Order Error</h1>
          <p className="text-muted-foreground mb-8">{error}</p>
          <Button asChild>
            <Link href="/cart">Return to Cart</Link>
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center max-w-md">
        <div className="mb-6 flex justify-center">
          <CheckCircle className="h-20 w-20 text-green-600" />
        </div>
        <h1 className="text-4xl font-bold mb-4">Order Complete!</h1>
        <p className="text-muted-foreground mb-2">Thank you for your purchase.</p>
        {orderId && <p className="text-sm text-muted-foreground mb-8">Order ID: {orderId}</p>}
        <div className="flex gap-4 justify-center">
          <Button asChild>
            <Link href="/dashboard">View Orders</Link>
          </Button>
          <Button variant="outline" asChild className="bg-transparent">
            <Link href="/shop">Continue Shopping</Link>
          </Button>
        </div>
      </div>
    </div>
  )
}
