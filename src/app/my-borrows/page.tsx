import type { Metadata } from "next"

import { MyBorrows } from "@/components/books/my-borrows"

export const metadata: Metadata = {
  title: "BookNook | My Borrows",
  description:
    "See the books you have borrowed from BookNook, check their due dates and return them when you are done.",
}

/**
 * /my-borrows — private route (src/proxy.ts redirects guests to
 * /login?next=/my-borrows). Shows the signed-in user's own active borrows and
 * returned history with a Return Book action in the MyBorrows Client Component.
 */
export default function MyBorrowsPage() {
  return <MyBorrows />
}
