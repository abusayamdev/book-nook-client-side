"use client"

import { GoogleIcon } from "@/components/auth/google-icon"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"

type GoogleAuthButtonProps = {
  onClick: () => void
  disabled?: boolean
}

/**
 * "or continue with" divider + Google sign-in button.
 * Shared by the Login and Register forms.
 * The actual OAuth flow is handled by the parent form (signIn.social).
 */
function GoogleAuthButton({ onClick, disabled }: GoogleAuthButtonProps) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <Separator className="flex-1" />
        <span className="text-xs text-muted-foreground">or continue with</span>
        <Separator className="flex-1" />
      </div>
      <Button
        type="button"
        variant="outline"
        className="w-full"
        disabled={disabled}
        onClick={onClick}
      >
        <GoogleIcon className="size-4" />
        Continue with Google
      </Button>
    </div>
  )
}

export { GoogleAuthButton }
