"use client"

import { useState } from "react"
import Link from "next/link"
import { Menu, X, ShoppingCart, User } from "lucide-react"
import { Button } from "@/components/ui/button"

interface MobileNavProps {
  cartCount?: number
  isLoggedIn?: boolean
}

export function MobileNav({ cartCount = 0, isLoggedIn = false }: MobileNavProps) {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <>
      <Button variant="ghost" size="icon" className="md:hidden" onClick={() => setIsOpen(true)}>
        <Menu className="h-5 w-5" />
      </Button>

      {isOpen && (
        <>
          <div className="fixed inset-0 bg-background z-50 md:hidden">
            <div className="flex flex-col h-full">
              <div className="flex items-center justify-between p-4 border-b border-border">
                <Link href="/" className="text-2xl font-bold tracking-wider" onClick={() => setIsOpen(false)}>
                  DECK
                </Link>
                <Button variant="ghost" size="icon" onClick={() => setIsOpen(false)}>
                  <X className="h-5 w-5" />
                </Button>
              </div>

              <nav className="flex-1 overflow-y-auto">
                <div className="p-4 space-y-4">
                  <Link
                    href="/shop"
                    className="block text-lg font-medium uppercase tracking-wide py-3"
                    onClick={() => setIsOpen(false)}
                  >
                    Shop All
                  </Link>
                  <Link
                    href="/shop?category=t-shirts"
                    className="block text-lg font-medium uppercase tracking-wide py-3"
                    onClick={() => setIsOpen(false)}
                  >
                    T-Shirts
                  </Link>
                  <Link
                    href="/shop?category=hoodies"
                    className="block text-lg font-medium uppercase tracking-wide py-3"
                    onClick={() => setIsOpen(false)}
                  >
                    Hoodies
                  </Link>
                  <Link
                    href="/shop?category=bottoms"
                    className="block text-lg font-medium uppercase tracking-wide py-3"
                    onClick={() => setIsOpen(false)}
                  >
                    Bottoms
                  </Link>
                  <Link
                    href="/shop?category=accessories"
                    className="block text-lg font-medium uppercase tracking-wide py-3"
                    onClick={() => setIsOpen(false)}
                  >
                    Accessories
                  </Link>
                </div>

                <div className="border-t border-border p-4 space-y-2">
                  <Link
                    href="/cart"
                    className="flex items-center gap-3 text-lg font-medium py-3"
                    onClick={() => setIsOpen(false)}
                  >
                    <ShoppingCart className="h-5 w-5" />
                    Cart {cartCount > 0 && `(${cartCount})`}
                  </Link>
                  <Link
                    href={isLoggedIn ? "/dashboard" : "/auth/login"}
                    className="flex items-center gap-3 text-lg font-medium py-3"
                    onClick={() => setIsOpen(false)}
                  >
                    <User className="h-5 w-5" />
                    {isLoggedIn ? "Account" : "Sign In"}
                  </Link>
                </div>
              </nav>
            </div>
          </div>
        </>
      )}
    </>
  )
}
