import Link from "next/link"
import { ShoppingCart, User } from "lucide-react"
import { Button } from "@/components/ui/button"
import { createClient } from "@/lib/supabase/server"
import { CartCount } from "@/components/cart-count"
import { MobileNav } from "@/components/mobile-nav"

export async function Header() {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  // Fetch cart count if user is logged in
  let cartCount = 0
  if (user) {
    const { count } = await supabase
      .from("cart_items")
      .select("*", { count: "exact", head: true })
      .eq("user_id", user.id)

    cartCount = count || 0
  }

  return (
    <header className="sticky top-0 z-50 w-full border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div className="container mx-auto flex h-16 items-center justify-between px-4">
        <Link href="/" className="text-2xl font-bold tracking-wider">
          DECK
        </Link>

        <nav className="hidden items-center gap-8 md:flex">
          <Link
            href="/shop"
            className="text-sm font-medium uppercase tracking-wide hover:text-muted-foreground transition-colors"
          >
            Shop
          </Link>
          <Link
            href="/shop?category=t-shirts"
            className="text-sm font-medium uppercase tracking-wide hover:text-muted-foreground transition-colors"
          >
            T-Shirts
          </Link>
          <Link
            href="/shop?category=hoodies"
            className="text-sm font-medium uppercase tracking-wide hover:text-muted-foreground transition-colors"
          >
            Hoodies
          </Link>
          <Link
            href="/shop?category=accessories"
            className="text-sm font-medium uppercase tracking-wide hover:text-muted-foreground transition-colors"
          >
            Accessories
          </Link>
        </nav>

        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" asChild className="relative hidden md:flex">
            <Link href="/cart" aria-label="Shopping cart">
              <ShoppingCart className="h-5 w-5" />
              {cartCount > 0 && <CartCount count={cartCount} />}
            </Link>
          </Button>
          <Button variant="ghost" size="icon" asChild className="hidden md:flex">
            <Link href={user ? "/dashboard" : "/auth/login"} aria-label="User account">
              <User className="h-5 w-5" />
            </Link>
          </Button>
          <MobileNav cartCount={cartCount} isLoggedIn={!!user} />
        </div>
      </div>
    </header>
  )
}
