import "server-only"

import { createClient } from "@supabase/supabase-js"

/** Bypasses row-level security. Use only after the server has checked the request itself. */
export function createAdminClient() {
  const url = process.env.SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!url || !key) {
    throw new Error("SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set to record orders")
  }

  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } })
}
