import { betterAuth } from "better-auth"
import { mongodbAdapter } from "better-auth/adapters/mongodb"
import { nextCookies } from "better-auth/next-js"
import { jwt } from "better-auth/plugins"

import { getDb, getMongoClient } from "@/lib/db"

// Server-only Better Auth instance (Next.js-hosted, MongoDB adapter).
// Session cookie handles browser↔auth state; the JWT plugin issues
// short-lived bearer tokens for the separate Express API (Phase 1/2 spikes).
// Email verification and password reset are intentionally NOT enabled
// (assignment requirement).

const baseURL = process.env.BETTER_AUTH_URL ?? "http://localhost:3000"
const isAtlas = (process.env.MONGODB_URI ?? "").startsWith("mongodb+srv://")
const googleClientId = process.env.GOOGLE_CLIENT_ID
const googleClientSecret = process.env.GOOGLE_CLIENT_SECRET

export const auth = betterAuth({
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL,
  trustedOrigins: Array.from(new Set([baseURL, "http://localhost:3000"])),
  database: mongodbAdapter(
    getDb(),
    isAtlas ? { client: getMongoClient() } : { transaction: false }
  ),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 6,
    maxPasswordLength: 128,
  },
  ...(googleClientId && googleClientSecret
    ? {
        socialProviders: {
          google: {
            clientId: googleClientId,
            clientSecret: googleClientSecret,
          },
        },
      }
    : {}),
  plugins: [
    jwt({
      jwt: {
        issuer: baseURL,
        audience: baseURL,
        expirationTime: "15m",
        // Keep bearer tokens minimal — the default payload embeds the
        // whole user profile (name/email). The API only needs the id (sub).
        definePayload: ({ user }) => ({ id: user.id }),
      },
    }),
    // Must be the last plugin (official Next.js integration guidance).
    nextCookies(),
  ],
})
