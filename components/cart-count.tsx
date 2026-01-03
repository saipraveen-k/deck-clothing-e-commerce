"use client"

export function CartCount({ count }: { count: number }) {
  return (
    <span className="absolute -top-1 -right-1 h-5 w-5 rounded-full bg-foreground text-background text-xs flex items-center justify-center font-bold">
      {count}
    </span>
  )
}
