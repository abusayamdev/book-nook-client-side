"use client"

import * as React from "react"
import Link from "next/link"
import {
  ArrowLeft,
  BookOpen,
  CircleAlert,
  LoaderCircle,
  LogIn,
  Pencil,
} from "lucide-react"
import { toast } from "sonner"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ApiError, borrowBook, fetchBook, type Book } from "@/lib/api"
import { authClient, useSession } from "@/lib/auth-client"
import { cn } from "@/lib/utils"

type LoadState =
  | { status: "loading" }
  | { status: "error"; message: string; notFound: boolean }
  | { status: "ready"; book: Book }

function LoadingPanel({ label }: { label: string }) {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 items-center justify-center px-4 py-16">
      <p className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
        <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
        {label}
      </p>
    </main>
  )
}

/**
 * /books/[id] — Book Details (private route, protected by src/proxy.ts).
 *
 * Shows the cover, title, author, category, description, availability and
 * who added the book. The signed-in owner of the book cannot borrow it
 * (the API rejects that too); everyone else can open the "Borrow This Book"
 * modal and confirm the borrow.
 *
 * Borrow flow:
 *  1. Click "Borrow This Book" → dialog with read-only name + email.
 *  2. Confirm Borrow → authClient.token() gives a short-lived JWT.
 *  3. POST /borrows { bookId } with Authorization: Bearer <JWT>.
 *  4. On success → toast with the due date, close dialog, refresh the book
 *     so the available copy count updates (or "Not Available" is shown).
 */
function BookDetails({ bookId }: { bookId: string }) {
  const { data: session, isPending: sessionPending } = useSession()
  const user = session?.user

  const [state, setState] = React.useState<LoadState>({ status: "loading" })
  const [attempt, setAttempt] = React.useState(0)
  const [coverFailed, setCoverFailed] = React.useState(false)

  // Borrow modal state
  const [borrowOpen, setBorrowOpen] = React.useState(false)
  const [borrowing, setBorrowing] = React.useState(false)
  const [borrowError, setBorrowError] = React.useState<string | null>(null)

  // --- Load the book --------------------------------------------------------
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

  // --- Confirm borrow ---------------------------------------------------------
  async function handleConfirmBorrow() {
    if (state.status !== "ready") return
    setBorrowError(null)
    setBorrowing(true)
    try {
      // 1) Ask Better Auth for a short-lived JWT (never the session cookie).
      const { data: tokenData, error: tokenError } = await authClient.token()
      if (tokenError || !tokenData?.token) {
        throw new Error(
          tokenError?.message ?? "Could not verify your session. Please login again."
        )
      }

      // 2) The Express API takes the borrower from the JWT subject — the body
      //    only contains the bookId.
      const borrow = await borrowBook(state.book.id, tokenData.token)

      const due = new Date(borrow.dueDate).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      })
      toast.success("Book borrowed!", {
        description: `Please return "${borrow.bookTitle}" by ${due}.`,
      })
      setBorrowOpen(false)

      // 3) Refresh the book so availability reflects the server's state
      //    (the current view stays visible while the request is in flight).
      setAttempt((value) => value + 1)
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Could not borrow this book. Please try again."
      setBorrowError(message)
      toast.error("Borrow failed", { description: message })
    } finally {
      setBorrowing(false)
    }
  }

  // --- Render states ----------------------------------------------------------
  if (sessionPending || state.status === "loading") {
    return <LoadingPanel label={sessionPending ? "Checking your session…" : "Loading book…"} />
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
              Book details are available to signed-in members. Login to open this
              book and borrow it.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link
              href={`/login?next=${encodeURIComponent(`/books/${bookId}`)}`}
              className={buttonVariants()}
            >
              Login
            </Link>
          </CardContent>
        </Card>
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
              href="/books"
              className={buttonVariants({ variant: state.notFound ? "default" : "outline" })}
            >
              Browse All Books
            </Link>
          </CardContent>
        </Card>
      </main>
    )
  }

  const book = state.book
  const isOwner = book.createdBy === user.id
  const showCover = Boolean(book.image) && !coverFailed

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
      <Link
        href="/books"
        className="inline-flex items-center gap-1.5 rounded-md text-sm text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60"
      >
        <ArrowLeft className="size-4" aria-hidden="true" /> Back to All Books
      </Link>

      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)] lg:gap-12">
        {/* ---- Cover ---------------------------------------------------------- */}
        <div className="mx-auto w-full max-w-[340px]">
          <div className="relative aspect-[3/4] w-full overflow-hidden rounded-2xl border bg-muted shadow-sm">
            {showCover && book.image ? (
              // eslint-disable-next-line @next/next/no-img-element -- covers come from arbitrary hosts (imgbb / legacy URLs)
              <img
                src={book.image}
                alt={`${book.title} cover`}
                className="size-full object-contain"
                onError={() => setCoverFailed(true)}
              />
            ) : (
              <div className="flex size-full flex-col items-center justify-center gap-3 bg-gradient-to-br from-muted to-secondary text-muted-foreground">
                <BookOpen className="size-14" aria-hidden="true" />
                <span className="px-6 text-center text-sm font-medium">{book.title}</span>
              </div>
            )}
          </div>
        </div>

        {/* ---- Info ----------------------------------------------------------- */}
        <div className="flex min-w-0 flex-col gap-5">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="secondary" className="px-2.5 py-1 text-xs">
              {book.category}
            </Badge>
            {book.isAvailable ? (
              <Badge className="border-transparent bg-emerald-600 px-2.5 py-1 text-xs text-white">
                Available
              </Badge>
            ) : (
              <Badge variant="destructive" className="px-2.5 py-1 text-xs">
                Not Available
              </Badge>
            )}
            {isOwner ? (
              <Badge variant="outline" className="px-2.5 py-1 text-xs">
                Your book
              </Badge>
            ) : null}
          </div>

          <div className="flex flex-col gap-2">
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              {book.title}
            </h1>
            <p className="text-base text-muted-foreground">
              by <span className="font-medium text-foreground">{book.author}</span>
            </p>
          </div>

          {/* Key facts */}
          <dl className="grid grid-cols-2 gap-4 rounded-xl border bg-card p-4 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-xs text-muted-foreground">Copies available</dt>
              <dd className="mt-1 font-medium">
                {book.availableCopies} of {book.totalCopies}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Published</dt>
              <dd className="mt-1 font-medium">{book.publishedYear ?? "—"}</dd>
            </div>
            <div>
              <dt className="text-xs text-muted-foreground">Added by</dt>
              <dd className="mt-1 font-medium">{book.createdByName || "Unknown"}</dd>
            </div>
          </dl>

          {/* Description */}
          <div className="flex flex-col gap-2">
            <h2 className="text-sm font-semibold">About this book</h2>
            <p className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground">
              {book.description || "No description was added for this book."}
            </p>
          </div>

          {/* Borrow action */}
          <div className="mt-1 flex flex-col gap-2 border-t pt-5">
            {isOwner ? (
              <>
                <div className="flex flex-wrap items-center gap-3">
                  <Button type="button" size="lg" className="h-10 rounded-full px-6" disabled>
                    You cannot borrow your own book
                  </Button>
                  <Link
                    href={`/books/${book.id}/edit`}
                    className={cn(
                      buttonVariants({ variant: "outline", size: "lg" }),
                      "h-10 rounded-full px-5"
                    )}
                  >
                    <Pencil aria-hidden="true" /> Edit Book
                  </Link>
                  <Link
                    href="/my-books"
                    className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-10 rounded-full px-5")}
                  >
                    Go to My Books
                  </Link>
                </div>
                <p className="text-xs text-muted-foreground">
                  You added this book, so you can manage it from My Books instead.
                </p>
              </>
            ) : (
              <>
                <Button
                  type="button"
                  size="lg"
                  className="h-10 w-fit rounded-full px-6"
                  disabled={!book.isAvailable}
                  onClick={() => {
                    setBorrowError(null)
                    setBorrowOpen(true)
                  }}
                >
                  <BookOpen aria-hidden="true" />
                  {book.isAvailable ? "Borrow This Book" : "Not Available"}
                </Button>
                <p className="text-xs text-muted-foreground">
                  {book.isAvailable
                    ? "You can keep it for up to 14 days and return it from My Borrows."
                    : "All copies are currently borrowed. Check back later."}
                </p>
              </>
            )}
          </div>
        </div>
      </div>

      {/* ---- Borrow modal ----------------------------------------------------- */}
      <Dialog
        open={borrowOpen}
        onOpenChange={(open) => {
          if (!borrowing) setBorrowOpen(open)
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Borrow this book</DialogTitle>
            <DialogDescription>
              Confirm your details to borrow &ldquo;{book.title}&rdquo;.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-4">
            {/* Book summary */}
            <div className="flex items-center gap-3 rounded-lg border bg-muted/40 p-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <BookOpen className="size-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="truncate font-medium">{book.title}</p>
                <p className="truncate text-xs text-muted-foreground">
                  by {book.author} · {book.availableCopies} of {book.totalCopies} available
                </p>
              </div>
            </div>

            {/* Read-only user details (from the session, not editable) */}
            <div className="flex flex-col gap-2">
              <Label htmlFor="borrow-name">User Name</Label>
              <Input id="borrow-name" value={user.name} readOnly className="bg-muted/60" />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="borrow-email">Email</Label>
              <Input id="borrow-email" value={user.email} readOnly className="bg-muted/60" />
            </div>
            <p className="text-xs text-muted-foreground">
              These fields are read-only — your name and email come from your
              account.
            </p>

            {borrowError ? (
              <Alert variant="destructive">
                <AlertTitle>Borrow failed</AlertTitle>
                <AlertDescription>{borrowError}</AlertDescription>
              </Alert>
            ) : null}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={borrowing}
              onClick={() => setBorrowOpen(false)}
            >
              Cancel
            </Button>
            <Button type="button" disabled={borrowing} onClick={handleConfirmBorrow}>
              {borrowing ? (
                <LoaderCircle className="animate-spin" aria-hidden="true" />
              ) : null}
              {borrowing ? "Borrowing…" : "Confirm Borrow"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  )
}

export { BookDetails }
