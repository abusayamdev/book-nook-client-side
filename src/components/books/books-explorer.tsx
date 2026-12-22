"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  LoaderCircle,
  Search,
  X,
} from "lucide-react"

import { BookCard } from "@/components/books/book-card"
import { Button, buttonVariants } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { fetchBooks, type BooksPage } from "@/lib/api"
import { cn } from "@/lib/utils"

const PAGE_SIZE = 12

/** The five categories offered by the Add Book form. */
const CATEGORIES = ["Fiction", "Science", "History", "Kids", "Others"] as const

const SORTS = ["newest", "oldest", "title_asc", "title_desc"] as const
type Sort = (typeof SORTS)[number]

const SORT_LABELS: Record<Sort, string> = {
  newest: "Newest first",
  oldest: "Oldest first",
  title_asc: "Title A–Z",
  title_desc: "Title Z–A",
}

const CATEGORY_ITEMS: Record<string, string> = {
  all: "All categories",
  ...Object.fromEntries(CATEGORIES.map((category) => [category, category])),
}

const AVAILABILITY_ITEMS: Record<string, string> = {
  all: "All availability",
  available: "Available only",
  out: "Out of copies",
}

function parseSort(value: string | null): Sort {
  return SORTS.includes(value as Sort) ? (value as Sort) : "newest"
}

/** Page numbers to show: all pages when few, otherwise current page ± 1 with first/last. */
function buildPageList(current: number, total: number): Array<number | "…"> {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1)

  const wanted = [1, current - 1, current, current + 1, total]
    .filter((page) => page >= 1 && page <= total)
    .sort((a, b) => a - b)
  const unique = [...new Set(wanted)]

  const out: Array<number | "…"> = []
  let previous = 0
  for (const page of unique) {
    if (page - previous > 1) out.push("…")
    out.push(page)
    previous = page
  }
  return out
}

type Result =
  | { key: string; status: "ready"; data: BooksPage }
  | { key: string; status: "error"; message: string }

/**
 * All Books catalogue: search + category / availability / sort filters +
 * pagination. All state lives in the URL query string
 * (?search=&category=&available=&sort=&page=) so filtered views can be
 * shared and the browser Back/Forward buttons work naturally.
 */
function BooksExplorer() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  // --- Read the current filters from the URL -----------------------------
  const search = searchParams.get("search") ?? ""
  const category = searchParams.get("category") ?? ""
  const available = searchParams.get("available") ?? ""
  const sort = parseSort(searchParams.get("sort"))
  const rawPage = Number(searchParams.get("page") ?? "1")
  const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1

  // --- Fetch whenever the URL filters change ------------------------------
  const [attempt, setAttempt] = React.useState(0)
  const [result, setResult] = React.useState<Result | null>(null)
  // `requestKey` ties a result to the exact filters it was fetched for, so
  // stale responses are ignored and "loading" is derived without an effect setState.
  const requestKey = `${search}|${category}|${available}|${sort}|${page}|${attempt}`

  React.useEffect(() => {
    let cancelled = false
    const key = `${search}|${category}|${available}|${sort}|${page}|${attempt}`

    fetchBooks({
      search: search || undefined,
      category: category || undefined,
      available:
        available === "true" ? true : available === "false" ? false : undefined,
      sort,
      page,
      limit: PAGE_SIZE,
    })
      .then((data) => {
        if (!cancelled) setResult({ key, status: "ready", data })
      })
      .catch((error: unknown) => {
        if (cancelled) return
        setResult({
          key,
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
  }, [search, category, available, sort, page, attempt])

  const state: { status: "loading" } | Result =
    result && result.key === requestKey ? result : { status: "loading" }

  // --- URL updaters --------------------------------------------------------
  /** Change one or more filters (resets pagination to page 1). */
  function updateParams(patch: Record<string, string | null>) {
    const next = new URLSearchParams(searchParams.toString())
    for (const [name, value] of Object.entries(patch)) {
      if (value === null || value === "") next.delete(name)
      else next.set(name, value)
    }
    next.delete("page")
    const qs = next.toString()
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false })
  }

  function goToPage(target: number, totalPages: number) {
    const clamped = Math.min(Math.max(1, target), Math.max(1, totalPages))
    const next = new URLSearchParams(searchParams.toString())
    if (clamped <= 1) next.delete("page")
    else next.set("page", String(clamped))
    const qs = next.toString()
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false })
    document
      .getElementById("all-books-heading")
      ?.scrollIntoView({ behavior: "smooth", block: "start" })
  }

  function clearFilters() {
    router.replace(pathname, { scroll: false })
  }

  function handleSearchSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const value = String(new FormData(event.currentTarget).get("search") ?? "").trim()
    updateParams({ search: value || null })
  }

  const hasFilters = Boolean(search || category || available || sort !== "newest")
  const data = state.status === "ready" ? state.data : null

  return (
    <div className="flex flex-col gap-6">
      {/* ---- Filter bar ---------------------------------------------------- */}
      <div className="flex flex-col gap-4 rounded-2xl border bg-card p-4 sm:p-5">
        <form onSubmit={handleSearchSubmit} className="flex gap-2" role="search">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              key={search} // resets the text when the URL search changes (Clear / Back)
              name="search"
              defaultValue={search}
              placeholder="Search by title, author or category…"
              aria-label="Search books"
              className="pl-9"
            />
          </div>
          <Button type="submit">Search</Button>
        </form>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {/* Category */}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="filter-category" className="text-xs text-muted-foreground">
              Category
            </Label>
            <Select
              items={CATEGORY_ITEMS}
              value={category || "all"}
              onValueChange={(value) =>
                updateParams({ category: value === "all" ? null : String(value) })
              }
            >
              <SelectTrigger id="filter-category" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(CATEGORY_ITEMS).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Availability */}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="filter-available" className="text-xs text-muted-foreground">
              Availability
            </Label>
            <Select
              items={AVAILABILITY_ITEMS}
              value={
                available === "true" ? "available" : available === "false" ? "out" : "all"
              }
              onValueChange={(value) =>
                updateParams({
                  available:
                    value === "available" ? "true" : value === "out" ? "false" : null,
                })
              }
            >
              <SelectTrigger id="filter-available" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(AVAILABILITY_ITEMS).map(([value, label]) => (
                  <SelectItem key={value} value={value}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Sort */}
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="filter-sort" className="text-xs text-muted-foreground">
              Sort by
            </Label>
            <Select
              items={SORT_LABELS}
              value={sort}
              onValueChange={(value) =>
                updateParams({
                  sort: String(value) === "newest" ? null : String(value),
                })
              }
            >
              <SelectTrigger id="filter-sort" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {SORTS.map((value) => (
                  <SelectItem key={value} value={value}>
                    {SORT_LABELS[value]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* ---- Result count + Clear filters ---------------------------------- */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground" role="status" aria-live="polite">
          {data
            ? `${data.pagination.total} ${data.pagination.total === 1 ? "book" : "books"} found`
            : state.status === "loading"
              ? "Loading books…"
              : ""}
        </p>
        {hasFilters ? (
          <Button type="button" variant="ghost" size="sm" onClick={clearFilters}>
            <X aria-hidden="true" /> Clear filters
          </Button>
        ) : null}
      </div>

      {/* ---- States --------------------------------------------------------- */}
      {state.status === "loading" ? (
        <div
          className="flex min-h-52 flex-col items-center justify-center gap-3 rounded-xl border border-dashed py-12 text-muted-foreground"
          role="status"
          aria-live="polite"
        >
          <LoaderCircle className="size-6 animate-spin" aria-hidden="true" />
          <p className="text-sm">Loading books…</p>
        </div>
      ) : null}

      {state.status === "error" ? (
        <div
          className="flex flex-col items-center gap-3 rounded-xl border border-destructive/30 bg-destructive/5 px-6 py-10 text-center"
          role="alert"
        >
          <CircleAlert className="size-6 text-destructive" aria-hidden="true" />
          <p className="max-w-md text-sm text-muted-foreground">{state.message}</p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setAttempt((value) => value + 1)}
          >
            Try again
          </Button>
        </div>
      ) : null}

      {data && data.items.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed px-6 py-12 text-center">
          <BookOpen className="size-7 text-muted-foreground" aria-hidden="true" />
          <div>
            <p className="font-medium">
              {hasFilters ? "No books match your filters" : "No books on the shelf yet"}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {hasFilters
                ? "Try a different search or clear the filters to see everything."
                : "Be the first to add a book to BookNook."}
            </p>
          </div>
          {hasFilters ? (
            <Button type="button" variant="outline" size="sm" onClick={clearFilters}>
              Clear filters
            </Button>
          ) : (
            <Link href="/add-book" className={cn(buttonVariants({ size: "sm" }))}>
              Add a Book
            </Link>
          )}
        </div>
      ) : null}

      {data && data.items.length > 0 ? (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {data.items.map((book) => (
            <BookCard key={book.id} book={book} />
          ))}
        </div>
      ) : null}

      {/* ---- Pagination ----------------------------------------------------- */}
      {data && data.pagination.totalPages > 1 ? (
        <nav aria-label="Catalogue pages" className="flex flex-col items-center gap-2 pt-2">
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => goToPage(page - 1, data.pagination.totalPages)}
            >
              <ChevronLeft aria-hidden="true" /> Prev
            </Button>
            {buildPageList(page, data.pagination.totalPages).map((entry, index) =>
              entry === "…" ? (
                <span key={`gap-${index}`} className="px-1 text-sm text-muted-foreground">
                  …
                </span>
              ) : (
                <Button
                  key={entry}
                  type="button"
                  size="sm"
                  variant={entry === page ? "default" : "outline"}
                  aria-current={entry === page ? "page" : undefined}
                  onClick={() => goToPage(entry, data.pagination.totalPages)}
                >
                  {entry}
                </Button>
              )
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={page >= data.pagination.totalPages}
              onClick={() => goToPage(page + 1, data.pagination.totalPages)}
            >
              Next <ChevronRight aria-hidden="true" />
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            Page {page} of {data.pagination.totalPages}
          </p>
        </nav>
      ) : null}
    </div>
  )
}

/** Suspense fallback for the explorer (shown until useSearchParams is ready). */
function CatalogueLoading() {
  return (
    <div
      className="flex min-h-52 flex-col items-center justify-center gap-3 rounded-xl border border-dashed py-12 text-muted-foreground"
      role="status"
      aria-live="polite"
    >
      <LoaderCircle className="size-6 animate-spin" aria-hidden="true" />
      <p className="text-sm">Loading books…</p>
    </div>
  )
}

export { BooksExplorer, CatalogueLoading }
