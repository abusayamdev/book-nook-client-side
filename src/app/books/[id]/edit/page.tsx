import type { Metadata } from "next"

import { EditBook } from "@/components/books/edit-book"

// Next.js 16 (Cache Components): dynamic route (book id + live data from the
// API) — same blocking-route setup as /books/[id].
export const instant = false

export const metadata: Metadata = {
  title: "BookNook | Edit Book",
  description:
    "Update the title, author, category, copies, cover or description of a book you added to BookNook.",
}

/**
 * /books/[id]/edit — Edit Book (private route, owner only; src/proxy.ts
 * redirects guests to /login?next=/books/[id]/edit). Loads the book in the
 * EditBook Client Component and reuses BookForm in "edit" mode.
 */
export default async function EditBookPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  return <EditBook bookId={id} />
}
