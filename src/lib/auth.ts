import { betterAuth } from "better-auth"
import { mongodbAdapter } from "better-auth/adapters/mongodb"
import { nextCookies } from "better-auth/next-js"
import { jwt } from "better-auth/plugins"

import { isGoogleLoginEnabled } from "@/lib/auth-config"
import { getDb, getMongoClient } from "@/lib/db"

/**
 * Better Auth server configuration (server-only file).
 *
 * This object is the single source of truth for authentication:
 *  - who the user is (user / session / account collections in MongoDB),
 *  - how the browser proves identity (httpOnly session cookie),
 *  - how the Express API can verify the same user (JWT plugin → JWKS).
 *
 * The API route at src/app/api/auth/[...all]/route.ts forwards every
 * `/api/auth/*` request to this instance.
 *
 * Note: email verification and password reset are intentionally NOT enabled
 * (per the assignment requirements).
 */

/**
 * Turn a Vercel host variable (e.g. "book-nook-client-side-ten.vercel.app")
 * into a clean https origin; returns null when the variable is absent.
 */
function vercelOrigin(host: string | undefined): string | null {
  const value = host?.trim()
  if (!value) return null
  const clean = value.replace(/\/+$/, "")
  return /^https?:\/\//.test(clean) ? clean : `https://${clean}`
}

// Public origin of this Next.js app (also used as JWT issuer + audience).
// Strip trailing slashes: BETTER_AUTH_URL="https://app.vercel.app/" must still
// match the browser Origin "https://app.vercel.app" and produce a clean JWT
// issuer/audience. On Vercel, fall back to the system production/deployment
// URL when BETTER_AUTH_URL is not set in the project's env vars.
const productionOrigin = vercelOrigin(process.env.VERCEL_PROJECT_PRODUCTION_URL)
const deploymentOrigin = vercelOrigin(process.env.VERCEL_URL)
// Fallback when hosted on a Vercel project that does not expose the system
// URL variables (or has no BETTER_AUTH_URL env): the deployed client origin.
const PRODUCTION_CLIENT_ORIGIN =
  "https://book-nook-client-side-three.vercel.app"
const baseURL = (
  process.env.BETTER_AUTH_URL?.trim() ||
  productionOrigin ||
  deploymentOrigin ||
  (process.env.VERCEL
    ? PRODUCTION_CLIENT_ORIGIN
    : "http://localhost:3000")
).replace(/\/+$/, "")

const trustedOrigins = Array.from(
  new Set(
    [
      baseURL,
      "http://localhost:3000",
      productionOrigin,
      deploymentOrigin,
      ...(process.env.VERCEL ? [PRODUCTION_CLIENT_ORIGIN] : []),
    ].filter((origin): origin is string => Boolean(origin))
  )
)

// Atlas (mongodb+srv) supports transactions, so we pass the MongoClient there.
// A local standalone MongoDB does not, so transactions are disabled for it.
const isAtlas = (process.env.MONGODB_URI ?? "").startsWith("mongodb+srv://")

export const auth = betterAuth({
  // Secret used to sign/encrypt auth data (from BETTER_AUTH_SECRET in .env.local).
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL,

  // Origins allowed to start an auth request (this app, localhost and the
  // Vercel deployment URLs when hosted there).
  trustedOrigins,

  // Where users, sessions and accounts are stored (MongoDB via the adapter).
  database: mongodbAdapter(
    getDb(),
    isAtlas ? { client: getMongoClient() } : { transaction: false }
  ),

  // Email + password sign-in / sign-up.
  // minPasswordLength 6 matches the assignment rule; the Register form also
  // enforces the uppercase + lowercase requirement before calling the API.
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 6,
    maxPasswordLength: 128,
  },

  // Google OAuth is only registered when both keys exist in the environment.
  // (The UI still shows the button and explains what is missing.)
  ...(isGoogleLoginEnabled()
    ? {
        socialProviders: {
          google: {
            clientId: process.env.GOOGLE_CLIENT_ID as string,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
          },
        },
      }
    : {}),

  plugins: [
    /**
     * JWT plugin: issues short-lived signed tokens (GET /api/auth/token).
     * The separate Express API verifies these tokens with the public keys
     * from GET /api/auth/jwks — it never receives the session cookie.
     *
     * The default payload contains the whole user profile; we keep only the
     * user id so bearer tokens do not leak name/email everywhere.
     */
    jwt({
      jwt: {
        issuer: baseURL,
        audience: baseURL,
        expirationTime: "15m",
        definePayload: ({ user }) => ({ id: user.id }),
      },
    }),

    /**
     * nextCookies: lets Better Auth set cookies from Server Actions.
     * It must be the LAST plugin in the array (official Next.js guidance).
     */
    nextCookies(),
  ],
})
