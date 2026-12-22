import { Suspense } from "react"
import type { Metadata } from "next"

import { BooksExplorer, CatalogueLoading } from "@/components/books/books-explorer"

export const metadata: Metadata = {
  title: "BookNook | All Books",
  description:
    "Browse the whole BookNook catalogue — search by title or author, filter by category and availability, and open any book to see its details.",
}

/**
 * /books — All Books (public route).
 *
 * The page shell (heading) renders on the server; the interactive
 * search/filter/pagination explorer is a Client Component wrapped in
 * Suspense because it reads the URL query string with useSearchParams().
 */
export default function AllBooksPage() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 py-10 sm:px-6">
      <header className="flex flex-col gap-2">
        <span className="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
          Browse the catalogue
        </span>
        <h1
          id="all-books-heading"
          className="scroll-mt-24 text-3xl font-bold tracking-tight sm:text-4xl"
        >
          All Books
        </h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Search the shelf, filter by category or availability, and open any book
          to see its details.
        </p>
      </header>

      <Suspense fallback={<CatalogueLoading />}>
        <BooksExplorer />
      </Suspense>
    </main>
  )
}
