import { Header } from "@/components/header"
import { Footer } from "@/components/footer"
import { createClient } from "@/lib/supabase/server"
import { ProductCard } from "@/components/product-card"

interface SearchParams {
  category?: string
}

export default async function ShopPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>
}) {
  const params = await searchParams
  const supabase = await createClient()

  // Fetch products with optional category filter
  let query = supabase.from("products").select("*, categories(slug)")

  if (params.category) {
    const { data: category } = await supabase.from("categories").select("id").eq("slug", params.category).single()

    if (category) {
      query = query.eq("category_id", category.id)
    }
  }

  const { data: products } = await query.order("created_at", { ascending: false })

  // Fetch all categories for filter
  const { data: categories } = await supabase.from("categories").select("*")

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main className="flex-1 py-12">
        <div className="container mx-auto px-4">
          <div className="mb-8">
            <h1 className="text-4xl md:text-5xl font-bold tracking-tight mb-4">
              {params.category ? categories?.find((c) => c.slug === params.category)?.name || "Shop" : "All Products"}
            </h1>
            <p className="text-muted-foreground">Discover our latest collection</p>
          </div>

          {/* Category Filter */}
          <div className="flex gap-3 mb-8 overflow-x-auto pb-2">
            <a
              href="/shop"
              className={`px-4 py-2 text-sm font-medium uppercase tracking-wide border transition-colors whitespace-nowrap ${
                !params.category
                  ? "bg-foreground text-background border-foreground"
                  : "border-border hover:border-foreground"
              }`}
            >
              All
            </a>
            {categories?.map((category) => (
              <a
                key={category.id}
                href={`/shop?category=${category.slug}`}
                className={`px-4 py-2 text-sm font-medium uppercase tracking-wide border transition-colors whitespace-nowrap ${
                  params.category === category.slug
                    ? "bg-foreground text-background border-foreground"
                    : "border-border hover:border-foreground"
                }`}
              >
                {category.name}
              </a>
            ))}
          </div>

          {/* Products Grid */}
          {products && products.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {products.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          ) : (
            <div className="text-center py-16">
              <p className="text-muted-foreground">No products found in this category.</p>
            </div>
          )}
        </div>
      </main>

      <Footer />
    </div>
  )
}
