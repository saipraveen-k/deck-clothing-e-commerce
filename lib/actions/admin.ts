"use server"

import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { z } from "zod"
import { isAdmin } from "@/lib/admin"
import { createClient } from "@/lib/supabase/server"

const productSchema = z.object({
  name: z.string().trim().min(1, "Enter a product name").max(200),
  slug: z
    .string()
    .trim()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and hyphens in the slug"),
  description: z.string().trim().max(5000),
  price: z.coerce.number().positive("Enter a price above 0").max(100000),
  stock: z.coerce.number().int("Enter a whole number for stock").min(0),
  category: z.union([z.string().uuid(), z.literal("")]),
})

function parseProduct(formData: FormData) {
  const text = (name: string) => String(formData.get(name) ?? "")
  const parsed = productSchema.safeParse({
    name: text("name"),
    slug: text("slug"),
    description: text("description"),
    price: text("price"),
    stock: text("stock"),
    category: text("category"),
  })

  if (!parsed.success) {
    return { error: parsed.error.issues[0].message }
  }

  const { name, slug, description, price, stock, category } = parsed.data
  return {
    values: {
      name,
      slug,
      description,
      price_in_cents: Math.round(price * 100),
      category_id: category || null,
      stock_quantity: stock,
    },
  }
}

const NOT_ALLOWED = { error: "Only admins can do this" }

function revalidateShop() {
  revalidatePath("/admin/products")
  revalidatePath("/shop")
  revalidatePath("/")
}

export async function createProduct(formData: FormData) {
  if (!(await isAdmin())) return NOT_ALLOWED

  const product = parseProduct(formData)
  if (product.error !== undefined) return { error: product.error }

  const supabase = await createClient()
  const { error } = await supabase
    .from("products")
    .insert({ ...product.values, image_url: "/placeholder.svg?height=600&width=600" })

  if (error) {
    return { error: error.code === "23505" ? "Another product already uses this slug" : error.message }
  }

  revalidateShop()
  redirect("/admin/products")
}

export async function updateProduct(productId: string, formData: FormData) {
  if (!(await isAdmin())) return NOT_ALLOWED

  const product = parseProduct(formData)
  if (product.error !== undefined) return { error: product.error }

  const supabase = await createClient()
  const { error } = await supabase
    .from("products")
    .update({ ...product.values, updated_at: new Date().toISOString() })
    .eq("id", productId)

  if (error) {
    return { error: error.code === "23505" ? "Another product already uses this slug" : error.message }
  }

  revalidateShop()
  redirect("/admin/products")
}

export async function deleteProduct(productId: string) {
  if (!(await isAdmin())) return NOT_ALLOWED

  const supabase = await createClient()
  const { error } = await supabase.from("products").delete().eq("id", productId)

  if (error) {
    return { error: error.message }
  }

  revalidateShop()
  return { success: true }
}
