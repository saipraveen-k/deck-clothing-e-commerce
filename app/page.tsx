import Link from "next/link"
import { ArrowRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Header } from "@/components/header"
import { Footer } from "@/components/footer"
import { createClient } from "@/lib/supabase/server"
import { ProductCard } from "@/components/product-card"

export default async function HomePage() {
  const supabase = await createClient()

  // Fetch featured products
  const { data: featuredProducts } = await supabase.from("products").select("*").eq("is_featured", true).limit(4)

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative h-[70vh] min-h-[500px] flex items-center justify-center overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-b from-background via-background/50 to-background" />
          <img
            src="/urban-streetwear-model-wearing-black-hoodie.jpg"
            alt="Hero"
            className="absolute inset-0 h-full w-full object-cover opacity-40"
          />
          <div className="relative z-10 container mx-auto px-4 text-center">
            <h1 className="text-5xl md:text-7xl lg:text-8xl font-bold tracking-tighter mb-6">
              STREET
              <br />
              ESSENTIALS
            </h1>
            <p className="text-lg md:text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
              Bold designs for those who dare to stand out. Discover our latest collection of premium streetwear.
            </p>
            <Button asChild size="lg" className="text-base">
              <Link href="/shop">
                Shop Now <ArrowRight className="ml-2 h-5 w-5" />
              </Link>
            </Button>
          </div>
        </section>

        {/* Featured Products */}
        <section className="py-16 md:py-24">
          <div className="container mx-auto px-4">
            <div className="flex items-center justify-between mb-12">
              <h2 className="text-3xl md:text-4xl font-bold tracking-tight">Featured Drops</h2>
              <Button variant="ghost" asChild>
                <Link href="/shop">
                  View All <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </Button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {featuredProducts?.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          </div>
        </section>

        {/* Category Grid */}
        <section className="py-16 md:py-24 bg-card">
          <div className="container mx-auto px-4">
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight mb-12 text-center">Shop by Category</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Link href="/shop?category=t-shirts" className="group relative h-80 overflow-hidden">
                <img
                  src="/black-streetwear-tshirt.jpg"
                  alt="T-Shirts"
                  className="absolute inset-0 h-full w-full object-cover transition-transform group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
                <div className="absolute bottom-0 left-0 p-8">
                  <h3 className="text-3xl font-bold mb-2">T-Shirts</h3>
                  <p className="text-muted-foreground">Classic and oversized fits</p>
                </div>
              </Link>

              <Link href="/shop?category=hoodies" className="group relative h-80 overflow-hidden">
                <img
                  src="/black-streetwear-hoodie.png"
                  alt="Hoodies"
                  className="absolute inset-0 h-full w-full object-cover transition-transform group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
                <div className="absolute bottom-0 left-0 p-8">
                  <h3 className="text-3xl font-bold mb-2">Hoodies</h3>
                  <p className="text-muted-foreground">Premium comfort</p>
                </div>
              </Link>
            </div>
          </div>
        </section>

        {/* Brand Statement */}
        <section className="py-16 md:py-24">
          <div className="container mx-auto px-4 text-center max-w-3xl">
            <h2 className="text-3xl md:text-5xl font-bold tracking-tight mb-6">Built for the streets</h2>
            <p className="text-lg text-muted-foreground leading-relaxed">
              DECK represents the intersection of urban culture and contemporary design. Each piece is crafted with
              premium materials and attention to detail, designed for individuals who define their own style.
            </p>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  )
}
