import type { Metadata } from "next"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"

import { BookForm } from "@/components/books/book-form"

export const metadata: Metadata = {
  title: "BookNook | Add Book",
  description:
    "Add a new book to the BookNook catalogue — upload a cover, set how many copies you have and share it with the community.",
}

/**
 * /add-book — Add Book (private route: src/proxy.ts redirects guests to
 * /login?next=/add-book). The interactive form is the BookForm Client
 * Component in "create" mode.
 */
export default function AddBookPage() {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
      <Link
        href="/books"
        className="inline-flex items-center gap-1.5 rounded-md text-sm text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60"
      >
        <ArrowLeft className="size-4" aria-hidden="true" /> Back to All Books
      </Link>

      <header className="mt-6 flex flex-col gap-2">
        <span className="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
          Share from your shelf
        </span>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Add a Book</h1>
        <p className="max-w-xl text-sm text-muted-foreground">
          Fill in the details below — your book will appear in the catalogue right
          away and other readers can start borrowing it.
        </p>
      </header>

      <div className="mt-8">
        <BookForm mode="create" />
      </div>
    </main>
  )
}
