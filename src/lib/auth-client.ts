import { createAuthClient } from "better-auth/react"
import { jwtClient } from "better-auth/client/plugins"

// Browser auth client. Same-origin by default (auth is hosted by this
// Next.js app at /api/auth/*). Set NEXT_PUBLIC_BETTER_AUTH_URL only if
// the auth server ever moves to a separate origin.
export const authClient = createAuthClient({
  baseURL: process.env.NEXT_PUBLIC_BETTER_AUTH_URL || undefined,
  plugins: [jwtClient()],
})

export const { signIn, signUp, signOut, useSession } = authClient
