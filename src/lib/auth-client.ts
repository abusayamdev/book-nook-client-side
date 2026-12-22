import { createAuthClient } from "better-auth/react"
import { jwtClient } from "better-auth/client/plugins"

/**
 * Browser-side auth client (safe to import in Client Components).
 *
 * It talks to the Better Auth routes hosted by this same Next.js app
 * (`/api/auth/*`), so no baseURL is needed by default.
 *
 * Returned methods (re-exported below for convenience):
 *  - signIn.email / signIn.social  → login (session cookie is set by the server)
 *  - signUp.email                  → create an account
 *  - signOut                       → end the session
 *  - useSession                    → React hook: { data, isPending, error }
 *
 * The jwtClient plugin only adds the ability to request a JWT for the API.
 * It is NOT used for the session — the session stays cookie-based.
 */
export const authClient = createAuthClient({
  baseURL: process.env.NEXT_PUBLIC_BETTER_AUTH_URL || undefined,
  plugins: [jwtClient()],
})

// Short named exports so components write `signIn.email(...)` instead of
// `authClient.signIn.email(...)`.
export const { signIn, signUp, signOut, useSession } = authClient
