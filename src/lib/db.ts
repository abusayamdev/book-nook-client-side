import { MongoClient, type Db } from "mongodb"

// Server-only MongoDB client (singleton across HMR reloads in dev).
// Set MONGODB_URI in .env.local (Atlas). The localhost fallback only keeps
// imports/builds working before the URI is configured — real auth calls
// will fail to connect until a reachable MongoDB URI is provided.

const uri = process.env.MONGODB_URI
const FALLBACK_URI = "mongodb://127.0.0.1:27017/booknook"

if (!uri) {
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
  // Recreate after HMR reloads / closed topologies (dev + Atlas flakes).
  if (!existing || existing.topology?.isClosed?.()) {
    globalThis.__booknookMongoClient = new MongoClient(uri ?? FALLBACK_URI, {
      serverSelectionTimeoutMS: 60000,
      connectTimeoutMS: 60000,
    })
  }
  return globalThis.__booknookMongoClient
}

export function getDb(): Db {
  return getMongoClient().db(process.env.DB_NAME || undefined)
}
