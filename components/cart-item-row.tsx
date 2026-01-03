"use client"

import { useState } from "react"
import Link from "next/link"
import { Minus, Plus, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { updateCartItemQuantity, removeFromCart } from "@/lib/actions/cart"
import { useToast } from "@/hooks/use-toast"

interface CartItemRowProps {
  item: {
    id: string
    quantity: number
    products: {
      id: string
      name: string
      slug: string
      price_in_cents: number
      image_url: string
      stock_quantity: number
    } | null
  }
}

export function CartItemRow({ item }: CartItemRowProps) {
  const [isUpdating, setIsUpdating] = useState(false)
  const { toast } = useToast()

  if (!item.products) return null

  const formattedPrice = (item.products.price_in_cents / 100).toFixed(2)
  const itemTotal = ((item.products.price_in_cents * item.quantity) / 100).toFixed(2)

  const handleUpdateQuantity = async (newQuantity: number) => {
    setIsUpdating(true)
    const result = await updateCartItemQuantity(item.id, newQuantity)

    if (result.error) {
      toast({
        title: "Error",
        description: result.error,
        variant: "destructive",
      })
    }

    setIsUpdating(false)
  }

  const handleRemove = async () => {
    setIsUpdating(true)
    const result = await removeFromCart(item.id)

    if (result.error) {
      toast({
        title: "Error",
        description: result.error,
        variant: "destructive",
      })
    } else {
      toast({
        title: "Removed from cart",
        description: "Item has been removed from your cart",
      })
    }

    setIsUpdating(false)
  }

  return (
    <div className="flex gap-4 border border-border p-4">
      <Link href={`/products/${item.products.slug}`} className="flex-shrink-0">
        <img
          src={item.products.image_url || "/placeholder.svg"}
          alt={item.products.name}
          className="h-24 w-24 object-cover"
        />
      </Link>

      <div className="flex-1 flex flex-col justify-between">
        <div>
          <Link href={`/products/${item.products.slug}`}>
            <h3 className="font-semibold hover:underline">{item.products.name}</h3>
          </Link>
          <p className="text-sm text-muted-foreground">${formattedPrice} each</p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8 bg-transparent"
            onClick={() => handleUpdateQuantity(item.quantity - 1)}
            disabled={isUpdating || item.quantity <= 1}
          >
            <Minus className="h-4 w-4" />
          </Button>
          <span className="w-12 text-center font-medium">{item.quantity}</span>
          <Button
            variant="outline"
            size="icon"
            className="h-8 w-8 bg-transparent"
            onClick={() => handleUpdateQuantity(item.quantity + 1)}
            disabled={isUpdating || item.quantity >= item.products.stock_quantity}
          >
            <Plus className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="flex flex-col items-end justify-between">
        <p className="font-bold">${itemTotal}</p>
        <Button
          variant="ghost"
          size="icon"
          className="h-8 w-8 text-destructive"
          onClick={handleRemove}
          disabled={isUpdating}
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
    </div>
  )
}
