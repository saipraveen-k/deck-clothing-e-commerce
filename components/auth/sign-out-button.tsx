"use client"

import { LogOut } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useToast } from "@/hooks/use-toast"
import { signOut } from "@/lib/actions/auth"

export function SignOutButton() {
  const { toast } = useToast()

  const handleSignOut = async () => {
    const result = await signOut()

    if (result?.error) {
      toast({
        title: "Error",
        description: result.error,
        variant: "destructive",
      })
      return
    }

    toast({
      title: "Signed out",
      description: "You have been signed out successfully",
    })

    // Redirect happens in server action
  }

  return (
    <Button variant="outline" onClick={handleSignOut} className="bg-transparent">
      <LogOut className="mr-2 h-4 w-4" />
      Sign Out
    </Button>
  )
}
