"use client"

import * as React from "react"
import Link from "next/link"
import {
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  Clock,
  History,
  Library,
  LoaderCircle,
  LogIn,
  RefreshCw,
  RotateCcw,
  TriangleAlert,
} from "lucide-react"
import { toast } from "sonner"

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
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs"
import {
  ApiError,
  fetchMyBorrows,
  returnBook,
  type Borrow,
  type BorrowsPage,
  type Pagination,
} from "@/lib/api"
import { authClient, useSession } from "@/lib/auth-client"
import { cn } from "@/lib/utils"

const PAGE_SIZE = 10
const DAY_MS = 24 * 60 * 60 * 1000

type BorrowTab = "active" | "returned"

type LoadResult = {
  key: string
  data?: BorrowsPage
  error?: string
  /** "now" captured when the page was fetched, so renders stay pure. */
  nowMs?: number
}

type DueTone = "overdue" | "today" | "soon" | "ok"

function formatDate(value: string | null): string {
  if (!value) return "—"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "—"
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  })
}

/**
 * Human-friendly due state for an active borrow (pure: takes `nowMs`).
 * Overdue comes from the API's derived `isOverdue` flag; the day counts are
 * computed from calendar days in the borrower's local timezone.
 */
function getDueInfo(borrow: Borrow, nowMs: number): { label: string; tone: DueTone } {
  const due = new Date(borrow.dueDate)
  const now = new Date(nowMs)
  const startOfDay = (date: Date) =>
    new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
  const daysLeft = Math.round((startOfDay(due) - startOfDay(now)) / DAY_MS)

  if (borrow.isOverdue || daysLeft < 0) {
    // Calendar days past the due date (due today but past its time = 0).
    if (daysLeft === 0) return { label: "Overdue — due today", tone: "overdue" }
    const overdueDays = Math.max(1, -daysLeft)
    return {
      label: `Overdue by ${overdueDays} ${overdueDays === 1 ? "day" : "days"}`,
      tone: "overdue",
    }
  }
  if (daysLeft === 0) return { label: "Due today", tone: "today" }
  if (daysLeft === 1) return { label: "Due tomorrow", tone: "soon" }
  if (daysLeft <= 3) return { label: `Due in ${daysLeft} days`, tone: "soon" }
  return { label: `Due in ${daysLeft} days`, tone: "ok" }
}

const DUE_TEXT: Record<DueTone, string> = {
  overdue: "text-destructive",
  today: "text-amber-600 dark:text-amber-400",
  soon: "text-amber-600 dark:text-amber-400",
  ok: "text-muted-foreground",
}

/**
 * One borrow record: cover snapshot, title, status/overdue badges, dates and
 * the contextual action (Return Book for active borrows, View Book for history).
 */
function BorrowRow({
  borrow,
  nowMs,
  returning,
  disabled,
  onReturn,
}: {
  borrow: Borrow
  nowMs: number
  /** true while THIS borrow is being returned (shows the pending spinner) */
  returning: boolean
  /** true while any return request is in flight (guards double submits) */
  disabled: boolean
  onReturn: (borrow: Borrow) => void
}) {
  const [imageFailed, setImageFailed] = React.useState(false)
  const showImage = Boolean(borrow.bookImage) && !imageFailed
  const isActive = borrow.status === "borrowed"
  const dueInfo = isActive ? getDueInfo(borrow, nowMs) : null

  return (
    <Card className="gap-0 py-4">
      <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-start">
        {/* Cover snapshot */}
        <Link
          href={`/books/${borrow.bookId}`}
          aria-label={`View ${borrow.bookTitle}`}
          className="block aspect-[3/4] w-20 shrink-0 self-start overflow-hidden rounded-lg border bg-muted outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {showImage && borrow.bookImage ? (
            // eslint-disable-next-line @next/next/no-img-element -- snapshot URLs come from arbitrary hosts (imgbb / legacy URLs)
            <img
              src={borrow.bookImage}
              alt={`${borrow.bookTitle} cover`}
              loading="lazy"
              onError={() => setImageFailed(true)}
              className="size-full object-contain"
            />
          ) : (
            <div className="flex size-full items-center justify-center text-muted-foreground">
              <BookOpen className="size-7" aria-hidden="true" />
            </div>
          )}
        </Link>

        {/* Details */}
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {isActive ? (
              dueInfo?.tone === "overdue" ? (
                <Badge variant="destructive">
                  <TriangleAlert aria-hidden="true" /> Overdue
                </Badge>
              ) : (
                <Badge variant="secondary">
                  <BookOpen aria-hidden="true" /> Borrowed
                </Badge>
              )
            ) : (
              <Badge
                variant="outline"
                className="border-emerald-600/30 bg-emerald-500/10 text-emerald-700 dark:border-emerald-400/30 dark:text-emerald-400"
              >
                <CheckCircle2 aria-hidden="true" /> Returned
              </Badge>
            )}
            {dueInfo?.tone === "today" || dueInfo?.tone === "soon" ? (
              <Badge
                variant="outline"
                className="border-amber-500/50 text-amber-700 dark:text-amber-400"
              >
                <Clock aria-hidden="true" /> Due soon
              </Badge>
            ) : null}
          </div>

          <Link
            href={`/books/${borrow.bookId}`}
            className="w-fit rounded-sm text-base leading-snug font-semibold outline-none hover:underline focus-visible:ring-2 focus-visible:ring-ring/60"
          >
            {borrow.bookTitle}
          </Link>

          {/* Due-date emphasis for active borrows */}
          {dueInfo ? (
            <p
              className={cn(
                "flex items-center gap-1.5 text-xs font-medium",
                DUE_TEXT[dueInfo.tone]
              )}
            >
              {dueInfo.tone === "overdue" ? (
                <TriangleAlert className="size-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <Clock className="size-3.5 shrink-0" aria-hidden="true" />
              )}
              {dueInfo.label}
            </p>
          ) : null}

          <dl className="mt-1 grid grid-cols-2 gap-x-4 gap-y-2 text-xs sm:grid-cols-3">
            <div>
              <dt className="text-muted-foreground">Borrowed</dt>
              <dd className="mt-0.5 font-medium">{formatDate(borrow.borrowedAt)}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">Due date</dt>
              <dd
                className={cn(
                  "mt-0.5 font-medium",
                  dueInfo ? DUE_TEXT[dueInfo.tone] : undefined
                )}
              >
                {formatDate(borrow.dueDate)}
              </dd>
            </div>
            {borrow.returnedAt ? (
              <div>
                <dt className="text-muted-foreground">Returned</dt>
                <dd className="mt-0.5 font-medium">{formatDate(borrow.returnedAt)}</dd>
              </div>
            ) : null}
          </dl>
        </div>

        {/* Action */}
        <div className="flex shrink-0 flex-col sm:items-end">
          {isActive ? (
            <Button
              type="button"
              size="sm"
              variant={dueInfo?.tone === "overdue" ? "default" : "outline"}
              className="w-full sm:w-auto"
              disabled={disabled}
              onClick={() => onReturn(borrow)}
            >
              {returning ? (
                <LoaderCircle className="animate-spin" aria-hidden="true" />
              ) : (
                <RotateCcw aria-hidden="true" />
              )}
              {returning ? "Returning…" : "Return Book"}
            </Button>
          ) : (
            <Link
              href={`/books/${borrow.bookId}`}
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "w-full sm:w-auto"
              )}
            >
              <BookOpen aria-hidden="true" /> View Book
            </Link>
          )}
        </div>
      </CardContent>
    </Card>
  )
}

/** Previous / Next controls shown only when there is more than one page. */
function BorrowPagination({
  pagination,
  tab,
  onPageChange,
}: {
  pagination: Pagination
  tab: BorrowTab
  onPageChange: (page: number) => void
}) {
  if (pagination.totalPages <= 1) return null

  return (
    <nav
      aria-label="Borrow records pages"
      className="mt-6 flex flex-wrap items-center justify-between gap-3"
    >
      <p className="text-xs text-muted-foreground">
        Page {pagination.page} of {pagination.totalPages} · {pagination.total}{" "}
        {tab === "active" ? "active" : "returned"}{" "}
        {pagination.total === 1 ? "borrow" : "borrows"}
      </p>
      <div className="flex gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={pagination.page <= 1}
          onClick={() => onPageChange(pagination.page - 1)}
        >
          <ChevronLeft aria-hidden="true" /> Previous
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={pagination.page >= pagination.totalPages}
          onClick={() => onPageChange(pagination.page + 1)}
        >
          Next <ChevronRight aria-hidden="true" />
        </Button>
      </div>
    </nav>
  )
}

/**
 * /my-borrows — the signed-in user's own borrow records.
 *
 * Two tabs:
 *  - Active   GET /borrows?status=active   (sorted by due date, soonest first)
 *  - History  GET /borrows?status=returned (newest first, with returnedAt)
 *
 * Every request asks authClient.token() for a short-lived JWT; the API scopes
 * the list to the token's userId, so users only ever see their own borrows.
 *
 * Return Book is confirm-free and double-submit-guarded: while a return is in
 * flight every Return button is disabled. DELETE /borrows/:id marks the
 * record returned (history is kept), then the active list refetches so the
 * row moves to History and the copy is available again.
 */
function MyBorrows() {
  const { data: session, isPending: sessionPending } = useSession()
  const userId = session?.user?.id ?? null

  const [tab, setTab] = React.useState<BorrowTab>("active")
  const [page, setPage] = React.useState(1)
  const [attempt, setAttempt] = React.useState(0)

  const requestKey = userId ? `${userId}:${tab}:${page}:${attempt}` : null
  const [result, setResult] = React.useState<LoadResult | null>(null)

  // Id of the borrow currently being returned (null = none in flight).
  const [returningId, setReturningId] = React.useState<string | null>(null)
  // Synchronous guard: state updates are async, so rapid double-clicks in the
  // same tick would both pass a state-only check before React re-renders.
  const returningRef = React.useRef<string | null>(null)

  // --- Load the current tab's borrows ----------------------------------------
  React.useEffect(() => {
    if (!userId) return
    let cancelled = false
    const key = `${userId}:${tab}:${page}:${attempt}`

    authClient
      .token()
      .then(({ data: tokenData, error: tokenError }) => {
        if (tokenError || !tokenData?.token) {
          throw new Error(
            tokenError?.message ?? "Could not verify your session. Please login again."
          )
        }
        return fetchMyBorrows(
          { status: tab, page, limit: PAGE_SIZE },
          tokenData.token
        )
      })
      .then((pageData) => {
        if (cancelled) return
        // The current page can disappear after a return (e.g. last item on
        // the last page) — jump back to the last page that still exists.
        if (page > pageData.pagination.totalPages) {
          setPage(pageData.pagination.totalPages)
          return
        }
        setResult({ key, data: pageData, nowMs: Date.now() })
      })
      .catch((loadError: unknown) => {
        if (cancelled) return
        setResult({
          key,
          error:
            loadError instanceof Error
              ? loadError.message
              : "Could not load your borrows. Please try again.",
        })
      })

    return () => {
      cancelled = true
    }
  }, [userId, tab, page, attempt])

  // Only trust a result that belongs to the tab/page currently shown, so
  // switching tabs shows the loading state instead of stale rows.
  const current = requestKey !== null && result?.key === requestKey ? result : null
  const loading = requestKey !== null && current === null
  const loadError = current?.error ?? null
  const pageData = current?.data ?? null
  const nowMs = current?.nowMs ?? 0

  function changeTab(value: unknown) {
    if (value !== "active" && value !== "returned") return
    if (value === tab) return
    setTab(value)
    setPage(1)
  }

  function retry() {
    setAttempt((value) => value + 1)
  }

  // --- Return a book ----------------------------------------------------------
  async function handleReturn(borrow: Borrow) {
    // Double-submit guard: ignore clicks while another return is in flight.
    // The ref check is synchronous, so even two clicks in the same tick only
    // start one request; the button `disabled` state covers later clicks.
    if (returningRef.current !== null) return
    returningRef.current = borrow.id
    setReturningId(borrow.id)
    try {
      // 1) Fresh short-lived JWT for the Express API.
      const { data: tokenData, error: tokenError } = await authClient.token()
      if (tokenError || !tokenData?.token) {
        throw new Error(
          tokenError?.message ?? "Could not verify your session. Please login again."
        )
      }

      // 2) DELETE /borrows/:id = return the copy (record kept as history).
      await returnBook(borrow.id, tokenData.token)

      // 3) Confirm with a toast, then refetch the active list so the row
      //    moves to History and pagination totals update.
      toast.success("Book returned", {
        description: `"${borrow.bookTitle}" is back on the shelf.`,
      })
      setAttempt((value) => value + 1)
    } catch (returnFailure) {
      const message =
        returnFailure instanceof Error
          ? returnFailure.message
          : "Could not return this book. Please try again."
      toast.error("Could not return the book", { description: message })
      // Already returned / record missing: refresh so stale rows disappear.
      if (
        returnFailure instanceof ApiError &&
        (returnFailure.status === 404 ||
          returnFailure.status === 409 ||
          returnFailure.code === "ALREADY_RETURNED")
      ) {
        setAttempt((value) => value + 1)
      }
    } finally {
      returningRef.current = null
      setReturningId(null)
    }
  }

  // --- Render states -----------------------------------------------------------
  if (sessionPending) {
    return (
      <main className="mx-auto flex w-full max-w-4xl flex-1 items-center justify-center px-4 py-16">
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
            <CardDescription className="max-w-sm text-balance">
              Sign in to see the books you have borrowed and return them.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Link
              href={`/login?next=${encodeURIComponent("/my-borrows")}`}
              className={buttonVariants()}
            >
              Login
            </Link>
          </CardContent>
        </Card>
      </main>
    )
  }

  const items = pageData?.items ?? []
  const activeCount = items.filter((borrow) => borrow.status === "borrowed").length
  const overdueCount = items.filter(
    (borrow) => borrow.status === "borrowed" && borrow.isOverdue
  ).length

  // Body shared by the loading / error / empty / list states for the open tab.
  let body: React.ReactNode
  if (loading) {
    body = (
      <div className="flex items-center justify-center py-16">
        <p className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
          <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
          {tab === "active" ? "Loading your active borrows…" : "Loading your history…"}
        </p>
      </div>
    )
  } else if (loadError) {
    body = (
      <Card className="mx-auto w-full max-w-md items-center text-center">
        <CardHeader className="w-full items-center gap-2">
          <span className="flex size-12 items-center justify-center rounded-full bg-muted text-destructive">
            <CircleAlert className="size-6" aria-hidden="true" />
          </span>
          <CardTitle className="text-xl">Could not load your borrows</CardTitle>
          <CardDescription className="max-w-sm text-balance">{loadError}</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap justify-center gap-2">
          <Button type="button" variant="outline" onClick={retry}>
            <RefreshCw aria-hidden="true" /> Try again
          </Button>
          <Link href="/books" className={buttonVariants({ variant: "outline" })}>
            Browse Books
          </Link>
        </CardContent>
      </Card>
    )
  } else if (pageData && items.length === 0) {
    body =
      tab === "active" ? (
        <Card className="mx-auto w-full max-w-md items-center gap-4 px-6 py-8 text-center">
          <span className="flex size-14 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <BookOpen className="size-7" aria-hidden="true" />
          </span>
          <div className="flex w-full flex-col items-center gap-2">
            <CardTitle className="text-xl">No active borrows</CardTitle>
            <CardDescription className="max-w-sm text-balance">
              You don&apos;t have any books borrowed right now. Browse the
              catalogue, pick something you like, and it will show up here
              with its due date.
            </CardDescription>
          </div>
          <Link href="/books" className={cn(buttonVariants(), "mt-1")}>
            <Library aria-hidden="true" /> Browse Books
          </Link>
        </Card>
      ) : (
        <Card className="mx-auto w-full max-w-md items-center gap-4 px-6 py-8 text-center">
          <span className="flex size-14 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <History className="size-7" aria-hidden="true" />
          </span>
          <div className="flex w-full flex-col items-center gap-2">
            <CardTitle className="text-xl">No history yet</CardTitle>
            <CardDescription className="max-w-sm text-balance">
              Books you return will appear here, so you can look back at
              everything you&apos;ve read.
            </CardDescription>
          </div>
          <Link href="/books" className={cn(buttonVariants(), "mt-1")}>
            <Library aria-hidden="true" /> Browse Books
          </Link>
        </Card>
      )
  } else if (pageData) {
    body = (
      <>
        <p className="mb-3 text-sm text-muted-foreground" aria-live="polite">
          {tab === "active" ? (
            <>
              <span className="font-medium text-foreground">{activeCount}</span>{" "}
              active {activeCount === 1 ? "borrow" : "borrows"}
              {overdueCount > 0 ? (
                <>
                  {" "}
                  ·{" "}
                  <span className="font-medium text-destructive">
                    {overdueCount} overdue
                  </span>
                </>
              ) : null}
            </>
          ) : (
            <>
              <span className="font-medium text-foreground">
                {pageData.pagination.total}
              </span>{" "}
              returned {pageData.pagination.total === 1 ? "book" : "books"}
            </>
          )}
          {pageData.pagination.totalPages > 1 ? (
            <> · page {pageData.pagination.page} of {pageData.pagination.totalPages}</>
          ) : null}
        </p>

        <div className="flex flex-col gap-4">
          {items.map((borrow) => (
            <BorrowRow
              key={borrow.id}
              borrow={borrow}
              nowMs={nowMs}
              returning={returningId === borrow.id}
              disabled={returningId !== null}
              onReturn={handleReturn}
            />
          ))}
        </div>

        <BorrowPagination
          pagination={pageData.pagination}
          tab={tab}
          onPageChange={setPage}
        />
      </>
    )
  } else {
    body = null
  }

  return (
    <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6 sm:py-10">
      {/* Header */}
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-2">
          <span className="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
            Your reading
          </span>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">My Borrows</h1>
          <p className="max-w-xl text-sm text-muted-foreground">
            Keep track of the books you have borrowed, see when they are due
            and return them when you are done. Only you can see your borrow
            records.
          </p>
        </div>
        <Link
          href="/books"
          className={cn(buttonVariants({ variant: "outline" }), "w-fit shrink-0")}
        >
          <Library aria-hidden="true" /> Browse Books
        </Link>
      </header>

      {/* Active / History tabs */}
      <Tabs
        value={tab}
        onValueChange={changeTab}
        className="mt-8 gap-6"
      >
        <TabsList className="h-9 w-full sm:w-fit" aria-label="Borrow records">
          <TabsTrigger value="active" className="gap-1.5 px-4">
            <BookOpen aria-hidden="true" /> Active
          </TabsTrigger>
          <TabsTrigger value="returned" className="gap-1.5 px-4">
            <History aria-hidden="true" /> History
          </TabsTrigger>
        </TabsList>

        {/* One panel kept in sync with the open tab */}
        <TabsContent value={tab}>{body}</TabsContent>
      </Tabs>
    </main>
  )
}

export { MyBorrows }
