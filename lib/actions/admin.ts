"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { createClient } from "@/lib/supabase/server"

export async function createProduct(formData: FormData) {
  const supabase = await createClient()

  const name = formData.get("name") as string
  const slug = formData.get("slug") as string
  const description = formData.get("description") as string
  const price = Number.parseFloat(formData.get("price") as string)
  const stock = Number.parseInt(formData.get("stock") as string, 10)
  const categoryId = formData.get("category") as string | null

  const { error } = await supabase.from("products").insert({
    name,
    slug,
    description,
    price_in_cents: Math.round(price * 100),
    category_id: categoryId || null,
    stock_quantity: stock,
    image_url: "/placeholder.svg?height=600&width=600",
  })

  if (error) {
    return { error: error.message }
  }

  revalidatePath("/admin/products")
  redirect("/admin/products")
}
