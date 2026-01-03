"use client"

import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Edit, Trash2 } from "lucide-react"

interface Product {
  id: string
  name: string
  slug: string
  price_in_cents: number
  stock_quantity: number
  categories: { name: string } | null
}

interface ProductsTableProps {
  products: Product[]
}

export function ProductsTable({ products }: ProductsTableProps) {
  return (
    <div className="border border-border">
      <div className="grid grid-cols-6 gap-4 p-4 border-b border-border bg-muted font-semibold text-sm">
        <div className="col-span-2">Product</div>
        <div>Category</div>
        <div>Price</div>
        <div>Stock</div>
        <div>Actions</div>
      </div>

      {products.length > 0 ? (
        products.map((product) => (
          <div key={product.id} className="grid grid-cols-6 gap-4 p-4 border-b border-border last:border-b-0">
            <div className="col-span-2">
              <p className="font-medium">{product.name}</p>
              <p className="text-sm text-muted-foreground">{product.slug}</p>
            </div>
            <div className="text-sm">{product.categories?.name || "Uncategorized"}</div>
            <div className="text-sm font-semibold">${(product.price_in_cents / 100).toFixed(2)}</div>
            <div className="text-sm">{product.stock_quantity}</div>
            <div className="flex gap-2">
              <Button variant="ghost" size="icon" className="h-8 w-8" asChild>
                <Link href={`/admin/products/${product.id}/edit`}>
                  <Edit className="h-4 w-4" />
                </Link>
              </Button>
              <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive">
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          </div>
        ))
      ) : (
        <div className="p-8 text-center text-muted-foreground">No products found</div>
      )}
    </div>
  )
}
