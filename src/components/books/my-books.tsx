"use client"

import * as React from "react"
import Link from "next/link"
import {
  BookOpen,
  BookPlus,
  CircleAlert,
  Eye,
  Library,
  LoaderCircle,
  LogIn,
  Pencil,
  RefreshCw,
  Trash2,
} from "lucide-react"
import { toast } from "sonner"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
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
import { ApiError, deleteBook, fetchBooks, type Book } from "@/lib/api"
import { authClient, useSession } from "@/lib/auth-client"
import { cn } from "@/lib/utils"

/** How many own books we ask for in one page (the API allows up to 50). */
const MY_BOOKS_LIMIT = 50

/**
 * One of the signed-in user's own books, with management actions.
 * Dead cover URLs fall back to the same placeholder used in the catalogue.
 */
function MyBookCard({
  book,
  onDelete,
}: {
  book: Book
  onDelete: (book: Book) => void
}) {
  const [imageFailed, setImageFailed] = React.useState(false)
  const showImage = Boolean(book.image) && !imageFailed
  const borrowedCopies = Math.max(0, book.totalCopies - book.availableCopies)

  return (
    <Card className="h-full gap-0 pt-0">
      {/* Cover image: shorter box, full image always visible (object-contain) */}
      <div className="relative h-56 w-full overflow-hidden bg-muted sm:h-60">
        {showImage && book.image ? (
          // eslint-disable-next-line @next/next/no-img-element -- covers come from arbitrary hosts (imgbb / legacy URLs)
          <img
            src={book.image}
            alt={`${book.title} cover`}
            loading="lazy"
            onError={() => setImageFailed(true)}
            className="size-full object-contain"
          />
        ) : (
          <div className="flex size-full flex-col items-center justify-center gap-1.5 bg-gradient-to-br from-muted to-secondary text-muted-foreground">
            <BookOpen className="size-8" aria-hidden="true" />
            <span className="line-clamp-2 px-3 text-center text-[11px] font-medium">
              {book.title}
            </span>
          </div>
        )}

        <Badge
          variant="secondary"
          className="absolute top-1.5 left-1.5 h-5 px-2 text-[11px] shadow-sm ring-1 ring-foreground/10"
        >
          {book.category}
        </Badge>
        {borrowedCopies > 0 ? (
          <Badge
            variant="outline"
            className="absolute top-1.5 right-1.5 h-5 bg-background/90 px-2 text-[11px] shadow-sm"
          >
            {borrowedCopies} on loan
          </Badge>
        ) : null}
      </div>

      <CardHeader className="gap-0.5 px-3 pt-3">
        <CardTitle
          className="line-clamp-2 text-sm leading-snug font-semibold"
          title={book.title}
        >
          {book.title}
        </CardTitle>
        <CardDescription className="line-clamp-1 text-xs">
          by {book.author}
        </CardDescription>
      </CardHeader>

      <CardContent className="flex-1 px-3 pt-2 pb-3">
        <p className="flex items-center gap-1.5 text-[11px] leading-snug text-muted-foreground sm:text-xs">
          <span
            className={cn(
              "size-1.5 shrink-0 rounded-full",
              book.isAvailable ? "bg-emerald-500" : "bg-destructive"
            )}
            aria-hidden="true"
          />
          {book.availableCopies} of {book.totalCopies} available
        </p>
      </CardContent>

      <CardFooter className="grid grid-cols-2 gap-2 px-3 py-2.5">
        <Link
          href={`/books/${book.id}`}
          className={cn(
            buttonVariants({ variant: "outline", size: "sm" }),
            "w-full gap-1 px-2 text-xs"
          )}
        >
          <Eye className="hidden sm:block" aria-hidden="true" /> View
        </Link>
        <Link
          href={`/books/${book.id}/edit`}
          className={cn(
            buttonVariants({ variant: "outline", size: "sm" }),
            "w-full gap-1 px-2 text-xs"
          )}
        >
          <Pencil className="hidden sm:block" aria-hidden="true" /> Edit
        </Link>
        <Button
          type="button"
          variant="destructive"
          size="sm"
          className="col-span-2 w-full gap-1 px-2 text-xs"
          onClick={() => onDelete(book)}
        >
          <Trash2 aria-hidden="true" /> Delete
        </Button>
      </CardFooter>
    </Card>
  )
}

/**
 * /my-books — books added by the signed-in user, with Edit / Delete.
 *
 * Flow:
 *  1. Wait for the Better Auth session (the route is private in src/proxy.ts).
 *  2. authClient.token() → GET /books?createdBy=me (Bearer JWT):
 *     the API returns only books whose createdBy === the JWT user.
 *  3. Each card links to the details page / edit form, or opens the delete
 *     confirmation dialog. Confirming asks for a fresh JWT and calls
 *     DELETE /books/:id; the API refuses (409) while copies are on loan.
 */
function MyBooks() {
  const { data: session, isPending: sessionPending } = useSession()
  const userId = session?.user?.id ?? null

  // null = loading; when loaded this is the user's own book list.
  const [books, setBooks] = React.useState<Book[] | null>(null)
  const [error, setError] = React.useState<string | null>(null)
  const [attempt, setAttempt] = React.useState(0)

  // Delete confirmation dialog
  const [deletingBook, setDeletingBook] = React.useState<Book | null>(null)
  const [deleting, setDeleting] = React.useState(false)
  const [deleteError, setDeleteError] = React.useState<string | null>(null)

  // --- Load the user's own books ---------------------------------------------
  React.useEffect(() => {
    if (!userId) return
    let cancelled = false

    authClient
      .token()
      .then(({ data: tokenData, error: tokenError }) => {
        if (tokenError || !tokenData?.token) {
          throw new Error(
            tokenError?.message ?? "Could not verify your session. Please login again."
          )
        }
        return fetchBooks(
          { createdBy: "me", sort: "newest", limit: MY_BOOKS_LIMIT },
          tokenData.token
        )
      })
      .then((page) => {
        if (!cancelled) setBooks(page.items)
      })
      .catch((loadError: unknown) => {
        if (cancelled) return
        setBooks([])
        setError(
          loadError instanceof Error
            ? loadError.message
            : "Could not load your books. Please try again."
        )
      })

    return () => {
      cancelled = true
    }
  }, [userId, attempt])

  function retry() {
    setError(null)
    setBooks(null)
    setAttempt((value) => value + 1)
  }

  // --- Delete (confirmation dialog) ------------------------------------------
  function openDeleteDialog(book: Book) {
    setDeleteError(null)
    setDeletingBook(book)
  }

  async function handleConfirmDelete() {
    if (!deletingBook || deleting) return
    setDeleteError(null)
    setDeleting(true)
    try {
      // 1) Fresh short-lived JWT for the Express API.
      const { data: tokenData, error: tokenError } = await authClient.token()
      if (tokenError || !tokenData?.token) {
        throw new Error(
          tokenError?.message ?? "Could not verify your session. Please login again."
        )
      }

      // 2) DELETE /books/:id (owner-only; refused while copies are borrowed).
      const bookId = deletingBook.id
      const title = deletingBook.title
      await deleteBook(bookId, tokenData.token)

      // 3) Drop it from the list, close the dialog and confirm with a toast.
      setBooks((current) => (current ?? []).filter((book) => book.id !== bookId))
      setDeletingBook(null)
      toast.success("Book deleted", {
        description: `"${title}" was removed from the catalogue.`,
      })
    } catch (deleteFailure) {
      const message =
        deleteFailure instanceof Error
          ? deleteFailure.message
          : "Could not delete this book. Please try again."
      setDeleteError(message)
      toast.error("Could not delete the book", { description: message })
      // If the server says the book is gone or not ours any more, refresh the list.
      if (
        deleteFailure instanceof ApiError &&
        (deleteFailure.status === 404 || deleteFailure.status === 403)
      ) {
        setAttempt((value) => value + 1)
      }
    } finally {
      setDeleting(false)
    }
  }

  // --- Render states -----------------------------------------------------------
  if (sessionPending) {
    return (
      <main className="mx-auto flex w-full max-w-6xl flex-1 items-center justify-center px-4 py-16">
        <p className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
          <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
          Checking your session…
        </p>
      </main>
    )
  }

  if (!userId) {
    return (
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-12">
        <Card className="w-full items-center text-center">
          <CardHeader className="w-full items-center gap-2">
            <span className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <LogIn className="size-6" aria-hidden="true" />
            </span>
            <CardTitle className="text-xl">Login required</CardTitle>
            <CardDescription>
              Sign in to see the books you have added and manage them.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link
              href={`/login?next=${encodeURIComponent("/my-books")}`}
              className={buttonVariants()}
            >
              Login
            </Link>
          </CardContent>
        </Card>
      </main>
    )
  }

  const totalBooks = books?.length ?? 0
  const availableBooks = (books ?? []).filter((book) => book.isAvailable).length
  const dialogBorrowedCopies = deletingBook
    ? Math.max(0, deletingBook.totalCopies - deletingBook.availableCopies)
    : 0
  const cannotDelete = dialogBorrowedCopies > 0

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
      {/* Header */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-2">
          <span className="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
            Your shelf
          </span>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">My Books</h1>
          <p className="max-w-xl text-sm text-muted-foreground">
            Books you have added to BookNook. Edit their details or remove them
            — you can only manage books that you added.
          </p>
        </div>
        <Link href="/add-book" className={cn(buttonVariants(), "w-fit shrink-0")}>
          <BookPlus aria-hidden="true" /> Add a Book
        </Link>
      </header>

      {/* Body */}
      <div className="mt-8">
        {error ? (
          <Card className="mx-auto w-full max-w-md items-center text-center">
            <CardHeader className="w-full items-center gap-2">
              <span className="flex size-12 items-center justify-center rounded-full bg-muted text-destructive">
                <CircleAlert className="size-6" aria-hidden="true" />
              </span>
              <CardTitle className="text-xl">Could not load your books</CardTitle>
              <CardDescription>{error}</CardDescription>
            </CardHeader>
            <CardContent className="flex flex-wrap justify-center gap-2">
              <Button type="button" variant="outline" onClick={retry}>
                <RefreshCw aria-hidden="true" /> Try again
              </Button>
              <Link href="/books" className={buttonVariants({ variant: "outline" })}>
                Browse All Books
              </Link>
            </CardContent>
          </Card>
        ) : books === null ? (
          <div className="flex items-center justify-center py-16">
            <p className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
              <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
              Loading your books…
            </p>
          </div>
        ) : totalBooks === 0 ? (
          <Card className="mx-auto w-full max-w-md items-center text-center">
            <CardHeader className="w-full items-center gap-2">
              <span className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <Library className="size-6" aria-hidden="true" />
              </span>
              <CardTitle className="text-xl">No books yet</CardTitle>
              <CardDescription>
                You haven&apos;t added any books to the catalogue. Share one from
                your shelf and it will show up here.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Link href="/add-book" className={buttonVariants()}>
                <BookPlus aria-hidden="true" /> Add Your First Book
              </Link>
            </CardContent>
          </Card>
        ) : (
          <>
            <div className="mb-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
              <span>
                <span className="font-medium text-foreground">{totalBooks}</span>{" "}
                {totalBooks === 1 ? "book" : "books"} added
              </span>
              <span aria-hidden="true">·</span>
              <span>
                <span className="font-medium text-foreground">{availableBooks}</span>{" "}
                currently available to borrow
              </span>
            </div>

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {books.map((book) => (
                <MyBookCard key={book.id} book={book} onDelete={openDeleteDialog} />
              ))}
            </div>
          </>
        )}
      </div>

      {/* Delete confirmation dialog */}
      <Dialog
        open={deletingBook !== null}
        onOpenChange={(open) => {
          if (deleting) return
          if (!open) {
            setDeletingBook(null)
            setDeleteError(null)
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <span className="flex size-11 items-center justify-center rounded-full bg-destructive/10 text-destructive">
              <Trash2 className="size-5" aria-hidden="true" />
            </span>
            <DialogTitle>Delete this book?</DialogTitle>
            <DialogDescription>
              {deletingBook ? (
                <>
                  &ldquo;{deletingBook.title}&rdquo; by {deletingBook.author} will be
                  permanently removed from the catalogue. This action cannot be
                  undone.
                </>
              ) : null}
            </DialogDescription>
          </DialogHeader>

          {cannotDelete ? (
            <Alert>
              <AlertTitle>Copies are still on loan</AlertTitle>
              <AlertDescription>
                {dialogBorrowedCopies}{" "}
                {dialogBorrowedCopies === 1 ? "copy is" : "copies are"} currently
                borrowed. A book can only be deleted after every copy has been
                returned.
              </AlertDescription>
            </Alert>
          ) : null}

          {deleteError ? (
            <Alert variant="destructive">
              <AlertTitle>Could not delete the book</AlertTitle>
              <AlertDescription>{deleteError}</AlertDescription>
            </Alert>
          ) : null}

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={deleting}
              onClick={() => {
                setDeletingBook(null)
                setDeleteError(null)
              }}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={deleting || cannotDelete}
              onClick={handleConfirmDelete}
            >
              {deleting ? (
                <LoaderCircle className="animate-spin" aria-hidden="true" />
              ) : (
                <Trash2 aria-hidden="true" />
              )}
              {deleting ? "Deleting…" : "Delete Book"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </main>
  )
}

export { MyBooks }
