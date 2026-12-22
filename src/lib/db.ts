import { MongoClient, type Db } from "mongodb"

/**
 * MongoDB connection helper (server-only).
 *
 * We create ONE MongoClient and reuse it: opening a new client for every
 * request would be slow and would exhaust the Atlas connection limit.
 *
 * In dev, Next.js reloads modules on every edit (HMR). A module-level
 * variable would be recreated and the old client would leak connections,
 * so the client is stored on `globalThis` and recreated only when missing
 * or when its connection pool ("topology") has been closed.
 *
 * MONGODB_URI comes from web/.env.local (MongoDB Atlas).
 */

const uri = process.env.MONGODB_URI
const FALLBACK_URI = "mongodb://127.0.0.1:27017/booknook"

if (!uri) {
  // Only helps local builds without env; real auth needs a reachable MongoDB.
  console.warn(
    "[db] MONGODB_URI is not set — falling back to mongodb://127.0.0.1:27017/booknook. " +
      "Set MONGODB_URI (Atlas) in .env.local for authentication to work."
  )
}

declare global {
  var __booknookMongoClient: MongoClient | undefined
}

export function getMongoClient(): MongoClient {
  const existing = globalThis.__booknookMongoClient as
    | (MongoClient & { topology?: { isClosed?: () => boolean } })
    | undefined

  // Reuse the existing client while its connection pool is still open.
  if (existing && !existing.topology?.isClosed?.()) {
    return existing
  }

  // Recreate after an HMR reload or if the previous pool was closed
  // (Atlas sometimes drops idle connections).
  const client = new MongoClient(uri ?? FALLBACK_URI, {
    serverSelectionTimeoutMS: 60000,
    connectTimeoutMS: 60000,
  })
  globalThis.__booknookMongoClient = client
  return client
}

/** Get the application database (name from DB_NAME env, default = URI database). */
export function getDb(): Db {
  return getMongoClient().db(process.env.DB_NAME || undefined)
}
