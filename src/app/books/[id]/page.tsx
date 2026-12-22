import type { Metadata } from "next"

import { BookDetails } from "@/components/books/book-details"

// Next.js 16 (Cache Components): this route is dynamic (book id + live data
// from the API) and the shared Navbar reads usePathname(), so the route is
// allowed to be a blocking route instead of an instantly prerendered shell.
// See node_modules/next/dist/docs/.../route-segment-config/instant.md
export const instant = false

export const metadata: Metadata = {
  title: "BookNook | Book Details",
  description: "View a book's details and borrow an available copy from BookNook.",
}

/**
 * /books/[id] — Book Details (private route: src/proxy.ts redirects guests
 * to /login?next=/books/[id]).
 *
 * params is a Promise in Next.js 16 — it is awaited here, then the id is
 * handed to the BookDetails Client Component which loads the book from the
 * API and handles the borrow dialog.
 */
export default async function BookDetailsPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  return <BookDetails bookId={id} />
}
