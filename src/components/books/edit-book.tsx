"use client"

import * as React from "react"
import Link from "next/link"
import {
  ArrowLeft,
  BookOpen,
  CircleAlert,
  Library,
  LoaderCircle,
  LogIn,
  ShieldAlert,
} from "lucide-react"

import { BookForm } from "@/components/books/book-form"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { ApiError, fetchBook, type Book } from "@/lib/api"
import { useSession } from "@/lib/auth-client"

type LoadState =
  | { status: "loading" }
  | { status: "error"; message: string; notFound: boolean }
  | { status: "ready"; book: Book }

/**
 * /books/[id]/edit — Edit Book (private route, owner only).
 *
 * Flow:
 *  1. Wait for the Better Auth session.
 *  2. GET /books/:id to load the book.
 *  3. Only the owner (book.createdBy === user.id) sees the form; everybody
 *     else gets a "Not allowed" card (the API also rejects PATCH with 403).
 *  4. The shared BookForm opens in "edit" mode, pre-filled with the book's
 *     current details. Saving calls PATCH /books/:id with a fresh JWT.
 */
function EditBook({ bookId }: { bookId: string }) {
  const { data: session, isPending: sessionPending } = useSession()
  const user = session?.user

  const [state, setState] = React.useState<LoadState>({ status: "loading" })
  const [attempt, setAttempt] = React.useState(0)

  // --- Load the book ---------------------------------------------------------
  React.useEffect(() => {
    let cancelled = false

    fetchBook(bookId)
      .then((book) => {
        if (!cancelled) setState({ status: "ready", book })
      })
      .catch((error: unknown) => {
        if (cancelled) return
        const notFound =
          error instanceof ApiError &&
          (error.status === 404 || error.code === "INVALID_ID")
        setState({
          status: "error",
          notFound,
          message:
            error instanceof Error ? error.message : "Could not load this book.",
        })
      })

    return () => {
      cancelled = true
    }
  }, [bookId, attempt])

  function retry() {
    setState({ status: "loading" })
    setAttempt((value) => value + 1)
  }

  // --- Render states -----------------------------------------------------------
  if (sessionPending) {
    return (
      <main className="mx-auto flex w-full max-w-3xl flex-1 items-center justify-center px-4 py-16">
        <p className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
          <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
          Checking your session…
        </p>
      </main>
    )
  }

  if (!user) {
    return (
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-12">
        <Card className="w-full items-center text-center">
          <CardHeader className="w-full items-center gap-2">
            <span className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <LogIn className="size-6" aria-hidden="true" />
            </span>
            <CardTitle className="text-xl">Login required</CardTitle>
            <CardDescription>
              You need to be signed in to edit a book.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link
              href={`/login?next=${encodeURIComponent(`/books/${bookId}/edit`)}`}
              className={buttonVariants()}
            >
              Login
            </Link>
          </CardContent>
        </Card>
      </main>
    )
  }

  if (state.status === "loading") {
    return (
      <main className="mx-auto flex w-full max-w-3xl flex-1 items-center justify-center px-4 py-16">
        <p className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
          <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
          Loading book…
        </p>
      </main>
    )
  }

  if (state.status === "error") {
    return (
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-12">
        <Card className="w-full items-center text-center">
          <CardHeader className="w-full items-center gap-2">
            <span className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              {state.notFound ? (
                <BookOpen className="size-6" aria-hidden="true" />
              ) : (
                <CircleAlert className="size-6 text-destructive" aria-hidden="true" />
              )}
            </span>
            <CardTitle className="text-xl">
              {state.notFound ? "Book not found" : "Could not load this book"}
            </CardTitle>
            <CardDescription>
              {state.notFound
                ? "This book may have been removed, or the link is wrong."
                : state.message}
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap justify-center gap-2">
            {!state.notFound ? (
              <Button type="button" variant="outline" onClick={retry}>
                Try again
              </Button>
            ) : null}
            <Link
              href="/my-books"
              className={buttonVariants({ variant: state.notFound ? "default" : "outline" })}
            >
              <Library aria-hidden="true" /> Back to My Books
            </Link>
          </CardContent>
        </Card>
      </main>
    )
  }

  const book = state.book
  const isOwner = book.createdBy === user.id

  if (!isOwner) {
    return (
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-12">
        <Card className="w-full items-center text-center">
          <CardHeader className="w-full items-center gap-2">
            <span className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <ShieldAlert className="size-6" aria-hidden="true" />
            </span>
            <CardTitle className="text-xl">Not allowed</CardTitle>
            <CardDescription>
              Only the person who added &ldquo;{book.title}&rdquo; can edit it.
            </CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap justify-center gap-2">
            <Link href={`/books/${book.id}`} className={buttonVariants()}>
              <BookOpen aria-hidden="true" /> View Book Details
            </Link>
            <Link
              href="/my-books"
              className={buttonVariants({ variant: "outline" })}
            >
              Go to My Books
            </Link>
          </CardContent>
        </Card>
      </main>
    )
  }

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
      <Link
        href="/my-books"
        className="inline-flex items-center gap-1.5 rounded-md text-sm text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60"
      >
        <ArrowLeft className="size-4" aria-hidden="true" /> Back to My Books
      </Link>

      <header className="mt-6 flex flex-col gap-2">
        <span className="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
          Manage your book
        </span>
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Edit Book</h1>
        <p className="max-w-xl text-sm text-muted-foreground">
          Update the details for &ldquo;{book.title}&rdquo;. Changes show up in
          the catalogue right away.
        </p>
      </header>

      <div className="mt-8">
        <BookForm mode="edit" initial={book} />
      </div>
    </main>
  )
}

export { EditBook }
