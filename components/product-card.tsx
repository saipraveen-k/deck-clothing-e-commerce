import Link from "next/link"
import { Card, CardContent } from "@/components/ui/card"

interface Product {
  id: string
  name: string
  slug: string
  price_in_cents: number
  image_url: string
}

interface ProductCardProps {
  product: Product
}

export function ProductCard({ product }: ProductCardProps) {
  const formattedPrice = (product.price_in_cents / 100).toFixed(2)

  return (
    <Link href={`/products/${product.slug}`}>
      <Card className="group overflow-hidden border-border hover:border-foreground transition-colors">
        <div className="aspect-square overflow-hidden bg-muted">
          <img
            src={product.image_url || "/placeholder.svg"}
            alt={product.name}
            className="h-full w-full object-cover transition-transform group-hover:scale-105"
          />
        </div>
        <CardContent className="p-4">
          <h3 className="font-semibold text-base mb-1 truncate">{product.name}</h3>
          <p className="text-muted-foreground text-sm">${formattedPrice}</p>
        </CardContent>
      </Card>
    </Link>
  )
}
