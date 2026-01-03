import { redirect } from "next/navigation"
import { isAdmin } from "@/lib/admin"
import { Header } from "@/components/header"
import { Footer } from "@/components/footer"
import { ProductForm } from "@/components/admin/product-form"
import { createClient } from "@/lib/supabase/server"

export default async function NewProductPage() {
  const adminCheck = await isAdmin()

  if (!adminCheck) {
    redirect("/")
  }

  const supabase = await createClient()
  const { data: categories } = await supabase.from("categories").select("*")

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main className="flex-1 py-12">
        <div className="container mx-auto px-4 max-w-2xl">
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight mb-8">Add New Product</h1>
          <ProductForm categories={categories || []} />
        </div>
      </main>

      <Footer />
    </div>
  )
}
