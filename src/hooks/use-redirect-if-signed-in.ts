"use client"

import * as React from "react"
import { useRouter } from "next/navigation"

import { useSession } from "@/lib/auth-client"

/**
 * If the visitor is already signed in, send them away from
 * Login/Register pages (to `next`, or the home page).
 *
 * Why: a signed-in user should not see the Login form again.
 * `useSession` asks the auth server for the real session, so a
 * stale/forged cookie alone does not cause a redirect loop.
 */
function useRedirectIfSignedIn(next: string) {
  const router = useRouter()
  const { data: session, isPending } = useSession()

  React.useEffect(() => {
    if (!isPending && session?.user) {
      router.replace(next)
    }
  }, [isPending, session, next, router])
}

export { useRedirectIfSignedIn }
