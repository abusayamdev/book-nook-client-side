import { toNextJsHandler } from "better-auth/next-js"

import { auth } from "@/lib/auth"

/**
 * Better Auth HTTP endpoint: /api/auth/[...all]
 *
 * Every auth request (sign-up, sign-in, sign-out, session, Google callback,
 * JWT token, JWKS, …) is forwarded to the Better Auth instance in lib/auth.ts.
 * `toNextJsHandler` adapts Better Auth's handler to Next.js Route Handlers,
 * so no auth logic is written by hand in this file.
 */
export const { GET, POST } = toNextJsHandler(auth)
