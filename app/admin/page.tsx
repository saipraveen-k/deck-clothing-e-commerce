import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"
import { isAdmin } from "@/lib/admin"
import { Header } from "@/components/header"
import { Footer } from "@/components/footer"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { DollarSign, Package, ShoppingCart, Users } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"

export default async function AdminPage() {
  const adminCheck = await isAdmin()

  if (!adminCheck) {
    redirect("/")
  }

  const supabase = await createClient()

  // Fetch stats
  const { count: totalOrders } = await supabase.from("orders").select("*", { count: "exact", head: true })

  const { count: totalProducts } = await supabase.from("products").select("*", { count: "exact", head: true })

  const { data: orders } = await supabase.from("orders").select("total_amount_in_cents")

  const totalRevenue = orders?.reduce((acc, order) => acc + order.total_amount_in_cents, 0) || 0

  const { count: totalUsers } = await supabase.from("profiles").select("*", { count: "exact", head: true })

  // Fetch recent orders
  const { data: recentOrders } = await supabase
    .from("orders")
    .select(
      `
      *,
      profiles (
        email,
        full_name
      )
    `,
    )
    .order("created_at", { ascending: false })
    .limit(5)

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main className="flex-1 py-12">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between mb-8">
            <h1 className="text-4xl md:text-5xl font-bold tracking-tight">Admin Dashboard</h1>
            <Button asChild>
              <Link href="/admin/products">Manage Products</Link>
            </Button>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-12">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Total Revenue</CardTitle>
                <DollarSign className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">${(totalRevenue / 100).toFixed(2)}</div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Total Orders</CardTitle>
                <ShoppingCart className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{totalOrders || 0}</div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Total Products</CardTitle>
                <Package className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{totalProducts || 0}</div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Total Users</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{totalUsers || 0}</div>
              </CardContent>
            </Card>
          </div>

          {/* Recent Orders */}
          <div>
            <h2 className="text-2xl font-bold mb-6">Recent Orders</h2>
            <div className="border border-border">
              <div className="grid grid-cols-5 gap-4 p-4 border-b border-border bg-muted font-semibold text-sm">
                <div>Order ID</div>
                <div>Customer</div>
                <div>Date</div>
                <div>Total</div>
                <div>Status</div>
              </div>

              {recentOrders && recentOrders.length > 0 ? (
                recentOrders.map((order) => (
                  <div key={order.id} className="grid grid-cols-5 gap-4 p-4 border-b border-border last:border-b-0">
                    <div className="font-mono text-sm">#{order.id.slice(0, 8)}</div>
                    <div className="text-sm">{order.profiles?.email || "Unknown"}</div>
                    <div className="text-sm">{new Date(order.created_at).toLocaleDateString()}</div>
                    <div className="text-sm font-semibold">${(order.total_amount_in_cents / 100).toFixed(2)}</div>
                    <div className="text-sm capitalize">{order.status}</div>
                  </div>
                ))
              ) : (
                <div className="p-8 text-center text-muted-foreground">No orders yet</div>
              )}
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  )
}
