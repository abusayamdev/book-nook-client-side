import { NextRequest, NextResponse } from "next/server"
import { getSessionCookie } from "better-auth/cookies"

// Next.js 16 Proxy (formerly middleware). Optimistic check only:
// verifies a session cookie exists, then the page/API still validates
// the real session server-side. This keeps logged-in users on private
// routes across refreshes without a database call here.
export function proxy(request: NextRequest) {
  const sessionCookie = getSessionCookie(request)

  if (!sessionCookie) {
    const url = new URL("/login", request.url)
    url.searchParams.set("next", request.nextUrl.pathname)
    return NextResponse.redirect(url)
  }

  return NextResponse.next()
}

export const config = {
  matcher: ["/add-book", "/my-books", "/my-borrows", "/my-profile"],
}
