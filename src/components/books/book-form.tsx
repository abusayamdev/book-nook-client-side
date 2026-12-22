"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { BookPlus, LoaderCircle, LogIn, Save } from "lucide-react"
import { toast } from "sonner"

import { ImageUploadField } from "@/components/shared/image-upload-field"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { useImageField } from "@/hooks/use-image-field"
import { ApiError, createBook, updateBook, type Book } from "@/lib/api"
import { authClient, useSession } from "@/lib/auth-client"
import { BOOK_CATEGORIES } from "@/lib/book-constants"
import { cn } from "@/lib/utils"
import { getFieldErrors } from "@/lib/validations/auth"
import { bookFormSchema } from "@/lib/validations/book"

const CATEGORY_ITEMS: Record<string, string> = Object.fromEntries(
  BOOK_CATEGORIES.map((category) => [category, category])
)

type BookFormProps = {
  /** "create" for /add-book, "edit" for /books/[id]/edit */
  mode: "create" | "edit"
  /** Existing book (edit mode) — used to pre-fill every field. */
  initial?: Book
}

/**
 * Reusable Add / Edit Book form.
 *
 * Fields: Book Title, Author Name, Category (select), Total Copies,
 * Book Image, Short Description and the read-only User Name / Email of the
 * signed-in owner.
 *
 * The cover is NOT uploaded when it is picked: choosing a file only shows a
 * local preview. It goes to imgbb once, at save time, as step 2 below.
 *
 * Submit flow (both modes):
 *  1. zod validates the fields (bookFormSchema).
 *  2. If a new cover was picked, upload it now → imgbb URL.
 *  3. authClient.token() gives a short-lived JWT.
 *  4. create mode → POST /books · edit mode → PATCH /books/:id (Bearer JWT).
 *  5. Success → toast → open the book's details page.
 */
function BookForm({ mode, initial }: BookFormProps) {
  const router = useRouter()
  const { data: session, isPending: sessionPending } = useSession()
  const user = session?.user

  const [title, setTitle] = React.useState(initial?.title ?? "")
  const [author, setAuthor] = React.useState(initial?.author ?? "")
  const [category, setCategory] = React.useState(initial?.category ?? "")
  const [totalCopies, setTotalCopies] = React.useState(
    String(initial?.totalCopies ?? 1)
  )
  const [description, setDescription] = React.useState(initial?.description ?? "")
  // Book cover: existing URL (edit) or a local preview until the form is saved.
  const imageField = useImageField(initial?.image ?? "")

  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({})
  const [error, setError] = React.useState<string | null>(null)
  const [busy, setBusy] = React.useState(false)

  // ---------------------------------------------------------------------------
  // Submit: validate → get JWT → create or update → toast + go to the book
  // ---------------------------------------------------------------------------
  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    // 1) Validate with the shared schema.
    const parsed = bookFormSchema.safeParse({
      title,
      author,
      category,
      totalCopies,
      description,
    })
    if (!parsed.success) {
      const errors = getFieldErrors(parsed.error)
      setFieldErrors(errors)
      toast.error("Please fix the form", {
        description: Object.values(errors)[0],
      })
      return
    }
    setFieldErrors({})

    setBusy(true)
    try {
      // 2) Upload a freshly picked cover now (once, at save time). If no new
      //    file was picked this returns the existing URL (edit) or null.
      const imageUrl = await imageField.uploadIfNeeded()

      // 3) Short-lived JWT for the Express API.
      const { data: tokenData, error: tokenError } = await authClient.token()
      if (tokenError || !tokenData?.token) {
        throw new Error(
          tokenError?.message ?? "Could not verify your session. Please login again."
        )
      }

      // Only the fields the API accepts (owner, dates, availability are set server-side).
      // In edit mode a removed cover must be sent as `null` so the API clears it.
      const image =
        imageUrl ?? (mode === "edit" && initial?.image ? null : undefined)
      const input = {
        title: parsed.data.title,
        author: parsed.data.author,
        category: parsed.data.category,
        totalCopies: parsed.data.totalCopies,
        description: parsed.data.description ?? "",
        image,
      }

      // 4) Create or update.
      const book =
        mode === "edit" && initial
          ? await updateBook(initial.id, input, tokenData.token)
          : await createBook(input, tokenData.token)

      // 5) Feedback + navigate to the book's details page.
      toast.success(mode === "edit" ? "Book updated" : "Book added!", {
        description:
          mode === "edit"
            ? `"${book.title}" was saved.`
            : `"${book.title}" is now on the shelf.`,
      })
      router.push(`/books/${book.id}`)
      router.refresh()
    } catch (submitError) {
      // Map API field errors (VALIDATION_ERROR details) back onto the inputs.
      if (submitError instanceof ApiError && submitError.details) {
        setFieldErrors(submitError.details)
      }
      const message =
        submitError instanceof Error
          ? submitError.message
          : "Something went wrong. Please try again."
      setError(message)
      toast.error(
        mode === "edit" ? "Could not update the book" : "Could not add the book",
        { description: message }
      )
    } finally {
      setBusy(false)
    }
  }

  // ---------------------------------------------------------------------------
  // Render: session check first (the route is private via src/proxy.ts)
  // ---------------------------------------------------------------------------
  if (sessionPending) {
    return (
      <p className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
        <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
        Checking your session…
      </p>
    )
  }

  if (!user) {
    return (
      <Card className="mx-auto w-full max-w-md items-center text-center">
        <CardHeader className="w-full items-center gap-2">
          <span className="flex size-12 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <LogIn className="size-6" aria-hidden="true" />
          </span>
          <CardTitle className="text-xl">Login required</CardTitle>
          <CardDescription>
            You need to be signed in to {mode === "edit" ? "edit a book" : "add a book"}.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Link
            href={`/login?next=${encodeURIComponent(mode === "edit" && initial ? `/books/${initial.id}/edit` : "/add-book")}`}
            className={buttonVariants()}
          >
            Login
          </Link>
        </CardContent>
      </Card>
    )
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-6">
      {/* General error banner (network error, 403, 409, …) */}
      {error ? (
        <Alert variant="destructive">
          <AlertTitle>
            {mode === "edit" ? "Could not update the book" : "Could not add the book"}
          </AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {/* ---- Book details --------------------------------------------------- */}
      <Card>
        <CardHeader>
          <CardTitle>Book details</CardTitle>
          <CardDescription>
            Tell readers what the book is. Title, author and category are required.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <div className="grid gap-5 sm:grid-cols-2">
            {/* Book Title */}
            <div className="flex flex-col gap-2">
              <Label htmlFor="book-title">Book Title</Label>
              <Input
                id="book-title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="e.g. The Alchemist"
                maxLength={200}
                aria-invalid={fieldErrors.title ? true : undefined}
              />
              {fieldErrors.title ? (
                <p className="text-sm text-destructive">{fieldErrors.title}</p>
              ) : null}
            </div>

            {/* Author Name */}
            <div className="flex flex-col gap-2">
              <Label htmlFor="book-author">Author Name</Label>
              <Input
                id="book-author"
                value={author}
                onChange={(event) => setAuthor(event.target.value)}
                placeholder="e.g. Paulo Coelho"
                maxLength={120}
                aria-invalid={fieldErrors.author ? true : undefined}
              />
              {fieldErrors.author ? (
                <p className="text-sm text-destructive">{fieldErrors.author}</p>
              ) : null}
            </div>
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            {/* Category */}
            <div className="flex flex-col gap-2">
              <Label htmlFor="book-category">Category</Label>
              <Select
                items={CATEGORY_ITEMS}
                value={category || null}
                onValueChange={(value) => setCategory(String(value ?? ""))}
              >
                <SelectTrigger
                  id="book-category"
                  className="w-full"
                  aria-invalid={fieldErrors.category ? true : undefined}
                >
                  <SelectValue placeholder="Choose a category" />
                </SelectTrigger>
                <SelectContent>
                  {BOOK_CATEGORIES.map((value) => (
                    <SelectItem key={value} value={value}>
                      {value}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {fieldErrors.category ? (
                <p className="text-sm text-destructive">{fieldErrors.category}</p>
              ) : null}
            </div>

            {/* Total Copies */}
            <div className="flex flex-col gap-2">
              <Label htmlFor="book-copies">Total Copies</Label>
              <Input
                id="book-copies"
                type="number"
                inputMode="numeric"
                min={1}
                max={999}
                step={1}
                value={totalCopies}
                onChange={(event) => setTotalCopies(event.target.value)}
                aria-invalid={fieldErrors.totalCopies ? true : undefined}
              />
              {fieldErrors.totalCopies ? (
                <p className="text-sm text-destructive">{fieldErrors.totalCopies}</p>
              ) : (
                <p className="text-xs text-muted-foreground">
                  How many physical copies do you have to lend?
                </p>
              )}
            </div>
          </div>

          {/* Book Image — preview only; uploaded to imgbb when the form is saved */}
          <ImageUploadField
            id="book-image"
            label="Book Image"
            shape="cover"
            previewAlt="Selected book cover preview"
            previewUrl={imageField.previewUrl}
            uploadLabel="Upload cover"
            changeLabel="Change cover"
            statusMessage={
              imageField.hasPendingFile
                ? "Image selected — it will be uploaded when you save."
                : "Cover uploaded — it will be shown on the book card."
            }
            hint="JPG, PNG or WebP — max 5 MB. Optional — a placeholder is shown if empty."
            error={imageField.error}
            uploading={busy && imageField.hasPendingFile}
            disabled={busy}
            onFileSelect={imageField.selectFile}
            onRemove={imageField.remove}
          />

          {/* Short Description */}
          <div className="flex flex-col gap-2">
            <Label htmlFor="book-description">Short Description</Label>
            <Textarea
              id="book-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="A few lines about what the book is about…"
              rows={4}
              maxLength={2000}
              aria-invalid={fieldErrors.description ? true : undefined}
            />
            {fieldErrors.description ? (
              <p className="text-sm text-destructive">{fieldErrors.description}</p>
            ) : (
              <p className="text-xs text-muted-foreground">
                Optional — shown on the book&apos;s details page.
              </p>
            )}
          </div>
        </CardContent>

        {/* ---- Read-only owner info ------------------------------------------ */}
        <CardContent className="border-t pt-5">
          <div className="mb-4 flex flex-col gap-1">
            <h2 className="text-sm font-semibold">Added by</h2>
            <p className="text-xs text-muted-foreground">
              These come from your account and cannot be changed.
            </p>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="flex flex-col gap-2">
              <Label htmlFor="book-owner-name">User Name</Label>
              <Input id="book-owner-name" value={user.name} readOnly className="bg-muted/60" />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="book-owner-email">Email</Label>
              <Input id="book-owner-email" value={user.email} readOnly className="bg-muted/60" />
            </div>
          </div>
        </CardContent>

        <CardFooter className="justify-end gap-2 border-t pt-4">
          <Link
            href={mode === "edit" && initial ? `/books/${initial.id}` : "/books"}
            className={cn(buttonVariants({ variant: "outline" }))}
          >
            Cancel
          </Link>
          <Button type="submit" disabled={busy}>
            {busy ? (
              <LoaderCircle className="animate-spin" aria-hidden="true" />
            ) : mode === "edit" ? (
              <Save aria-hidden="true" />
            ) : (
              <BookPlus aria-hidden="true" />
            )}
            {busy
              ? mode === "edit"
                ? "Saving…"
                : "Adding…"
              : mode === "edit"
                ? "Save Changes"
                : "Add Book"}
          </Button>
        </CardFooter>
      </Card>
    </form>
  )
}

export { BookForm }
