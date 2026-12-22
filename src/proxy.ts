import { NextRequest, NextResponse } from "next/server"
import { getSessionCookie } from "better-auth/cookies"

/**
 * Route protection (Next.js 16 "Proxy", formerly called middleware).
 *
 * This is an OPTIMISTIC check: it only asks "does the browser have a
 * Better Auth session cookie?" — it does NOT validate the session against
 * the database. That keeps redirects fast and works on every request.
 *
 * A real security check still happens on the server:
 *  - pages call `useSession` / `getSession` when they need the user,
 *  - API routes verify the session or a JWT on every request.
 *
 * Why cookie-only matters for reloads: a logged-in user who refreshes a
 * private route still has the cookie, so they stay on the page instead of
 * being sent back to /login.
 */

export function proxy(request: NextRequest) {
  const hasSessionCookie = getSessionCookie(request)

  if (!hasSessionCookie) {
    // Send the visitor to /login and remember where they wanted to go,
    // e.g. /login?next=/my-books (path + query string, same-site only).
    const loginUrl = new URL("/login", request.url)
    loginUrl.searchParams.set(
      "next",
      request.nextUrl.pathname + request.nextUrl.search
    )
    return NextResponse.redirect(loginUrl)
  }

  return NextResponse.next()
}

// The proxy runs only on the private routes (Next.js requires this to be a
// literal object so it can be read at build time).
//  - /books/:id  → Book Details (the assignment lists it as a private route)
//  - /books/:id/edit → Edit Book (owner-only; the page + API check ownership)
//  - /add-book, /my-books, /my-borrows, /my-profile → member pages
// Note: /books (All Books) stays public — "/books/:id" only matches one segment,
// so the nested edit route needs its own matcher entry.
export const config = {
  matcher: [
    "/add-book",
    "/my-books",
    "/my-borrows",
    "/my-profile",
    "/books/:id",
    "/books/:id/edit",
  ],
}
