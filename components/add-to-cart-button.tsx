"use client"

import { useState } from "react"
import { ShoppingCart } from "lucide-react"
import { Button } from "@/components/ui/button"
import { addToCart } from "@/lib/actions/cart"
import { useToast } from "@/hooks/use-toast"
import { useRouter } from "next/navigation"

interface AddToCartButtonProps {
  productId: string
  disabled?: boolean
}

export function AddToCartButton({ productId, disabled }: AddToCartButtonProps) {
  const [isLoading, setIsLoading] = useState(false)
  const { toast } = useToast()
  const router = useRouter()

  const handleAddToCart = async () => {
    setIsLoading(true)

    const result = await addToCart(productId)

    if (result.error) {
      toast({
        title: "Error",
        description: result.error,
        variant: "destructive",
      })

      // If not logged in, redirect to login
      if (result.error.includes("logged in")) {
        router.push("/auth/login")
      }
    } else {
      toast({
        title: "Added to cart",
        description: "Item has been added to your cart",
      })
    }

    setIsLoading(false)
  }

  return (
    <Button size="lg" className="w-full" onClick={handleAddToCart} disabled={disabled || isLoading}>
      <ShoppingCart className="mr-2 h-5 w-5" />
      {isLoading ? "Adding..." : "Add to Cart"}
    </Button>
  )
}
