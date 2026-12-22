import type { Metadata } from "next"

import { MyBooks } from "@/components/books/my-books"

export const metadata: Metadata = {
  title: "BookNook | My Books",
  description:
    "See the books you have added to BookNook, edit their details or remove them from the catalogue.",
}

/**
 * /my-books — private route (src/proxy.ts redirects guests to
 * /login?next=/my-books). Lists the signed-in user's own books with Edit and
 * Delete actions in the MyBooks Client Component.
 */
export default function MyBooksPage() {
  return <MyBooks />
}
