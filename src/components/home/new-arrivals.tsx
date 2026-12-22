"use client"

import * as React from "react"
import Link from "next/link"
import { ArrowRight, BookOpen, CircleAlert, LoaderCircle } from "lucide-react"

import { BookCard } from "@/components/books/book-card"
import { Button, buttonVariants } from "@/components/ui/button"
import { fetchBooks, type Book } from "@/lib/api"
import { cn } from "@/lib/utils"

type State =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; books: Book[] }

/**
 * Home page "New Arrivals" section.
 *
 * Loads the 6 newest books from the Express API (GET /books?sort=newest&limit=6)
 * and shows them as cards. While loading it shows a spinner, on failure an
 * inline error with a "Try again" button, and when the shelf is empty a
 * friendly empty state. Below the cards sits the "See All Books" button.
 */
function NewArrivals() {
  const [state, setState] = React.useState<State>({ status: "loading" })
  // Changing `attempt` re-runs the effect (used by "Try again").
  const [attempt, setAttempt] = React.useState(0)

  React.useEffect(() => {
    let cancelled = false

    fetchBooks({ sort: "newest", limit: 6 })
      .then((data) => {
        if (!cancelled) setState({ status: "ready", books: data.items })
      })
      .catch((error: unknown) => {
        if (cancelled) return
        setState({
          status: "error",
          message:
            error instanceof Error
              ? error.message
              : "Could not load books. Please try again.",
        })
      })

    return () => {
      cancelled = true
    }
  }, [attempt])

  function retry() {
    setState({ status: "loading" })
    setAttempt((value) => value + 1)
  }

  return (
    <section aria-labelledby="new-arrivals-heading" className="flex flex-col gap-6">
      {/* Section heading */}
      <div className="flex flex-col gap-1.5">
        <span className="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
          Fresh on the shelf
        </span>
        <h2
          id="new-arrivals-heading"
          className="text-2xl font-bold tracking-tight sm:text-3xl"
        >
          New Arrivals
        </h2>
        <p className="text-sm text-muted-foreground">
          The latest books added by the BookNook community.
        </p>
      </div>

      {/* Loading */}
      {state.status === "loading" ? (
        <div
          className="flex min-h-52 flex-col items-center justify-center gap-3 rounded-xl border border-dashed py-12 text-muted-foreground"
          role="status"
          aria-live="polite"
        >
          <LoaderCircle className="size-6 animate-spin" aria-hidden="true" />
          <p className="text-sm">Loading the newest books…</p>
        </div>
      ) : null}

      {/* Error */}
      {state.status === "error" ? (
        <div
          className="flex flex-col items-center gap-3 rounded-xl border border-destructive/30 bg-destructive/5 px-6 py-10 text-center"
          role="alert"
        >
          <CircleAlert className="size-6 text-destructive" aria-hidden="true" />
          <p className="max-w-md text-sm text-muted-foreground">
            {state.message}
          </p>
          <Button variant="outline" size="sm" onClick={retry}>
            Try again
          </Button>
        </div>
      ) : null}

      {/* Empty shelf */}
      {state.status === "ready" && state.books.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed px-6 py-10 text-center">
          <BookOpen className="size-6 text-muted-foreground" aria-hidden="true" />
          <p className="text-sm text-muted-foreground">
            No books on the shelf yet — be the first to add one.
          </p>
          <Link
            href="/add-book"
            className={cn(buttonVariants({ variant: "outline", size: "sm" }))}
          >
            Add a Book
          </Link>
        </div>
      ) : null}

      {/* Cards + See All Books */}
      {state.status === "ready" && state.books.length > 0 ? (
        <>
          <div className="flex flex-wrap justify-center gap-4">
            {state.books.map((book) => (
              <div
                key={book.id}
                className="w-[calc((100%_-_1rem)/2)] sm:w-[calc((100%_-_2rem)/3)] lg:w-[calc((100%_-_3rem)/4)] xl:w-[calc((100%_-_5rem)/6)]"
              >
                <BookCard book={book} />
              </div>
            ))}
          </div>

          <div className="flex justify-center">
            <Link
              href="/books"
              className={cn(
                buttonVariants({ variant: "outline", size: "lg" }),
                "h-10 rounded-full px-6"
              )}
            >
              See All Books
              <ArrowRight aria-hidden="true" />
            </Link>
          </div>
        </>
      ) : null}
    </section>
  )
}

export { NewArrivals }
