// This file is no longer needed but kept for backwards compatibility
export function createClient() {
  throw new Error("Direct client access removed. Use server actions instead.")
}
