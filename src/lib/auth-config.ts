/**
 * Server-side check for optional Google OAuth configuration.
 *
 * The boolean result is safe to pass to client components
 * (the actual client id / secret values stay on the server).
 */
export function isGoogleLoginEnabled(): boolean {
  return Boolean(
    process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
  )
}
