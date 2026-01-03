import { notFound } from "next/navigation"
import { Header } from "@/components/header"
import { Footer } from "@/components/footer"
import { createClient } from "@/lib/supabase/server"
import { AddToCartButton } from "@/components/add-to-cart-button"

interface PageProps {
  params: Promise<{ slug: string }>
}

export default async function ProductPage({ params }: PageProps) {
  const { slug } = await params
  const supabase = await createClient()

  const { data: product } = await supabase
    .from("products")
    .select("*, categories(name, slug)")
    .eq("slug", slug)
    .single()

  if (!product) {
    notFound()
  }

  const formattedPrice = (product.price_in_cents / 100).toFixed(2)

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main className="flex-1 py-12">
        <div className="container mx-auto px-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
            {/* Product Image */}
            <div className="aspect-square bg-muted overflow-hidden">
              <img
                src={product.image_url || "/placeholder.svg"}
                alt={product.name}
                className="h-full w-full object-cover"
              />
            </div>

            {/* Product Details */}
            <div className="flex flex-col">
              <div className="mb-6">
                <p className="text-sm text-muted-foreground uppercase tracking-wide mb-2">{product.categories?.name}</p>
                <h1 className="text-4xl md:text-5xl font-bold tracking-tight mb-4">{product.name}</h1>
                <p className="text-3xl font-bold">${formattedPrice}</p>
              </div>

              <div className="mb-8">
                <p className="text-muted-foreground leading-relaxed">{product.description}</p>
              </div>

              <div className="mb-8">
                <p className="text-sm text-muted-foreground mb-4">
                  {product.stock_quantity > 0 ? (
                    <span className="text-foreground">In Stock ({product.stock_quantity} available)</span>
                  ) : (
                    <span className="text-destructive">Out of Stock</span>
                  )}
                </p>
              </div>

              <div className="space-y-4">
                <AddToCartButton productId={product.id} disabled={product.stock_quantity === 0} />
              </div>

              <div className="mt-12 pt-12 border-t border-border space-y-4">
                <div>
                  <h3 className="font-semibold mb-2">Product Details</h3>
                  <ul className="text-sm text-muted-foreground space-y-1">
                    <li>Premium quality materials</li>
                    <li>Relaxed fit</li>
                    <li>Machine washable</li>
                  </ul>
                </div>
                <div>
                  <h3 className="font-semibold mb-2">Shipping</h3>
                  <p className="text-sm text-muted-foreground">Free shipping on orders over $100</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  )
}
