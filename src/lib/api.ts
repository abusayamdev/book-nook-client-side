/**
 * Browser-side client for the BookNook Express API (the `api/` folder).
 *
 * The API base URL comes from NEXT_PUBLIC_API_URL (e.g. http://localhost:5000).
 * Every endpoint answers with the same envelope:
 *   success: { success: true,  message, data }
 *   failure: { success: false, message, error: { code, details? } }
 * This module unwraps that envelope and throws an ApiError carrying the
 * HTTP status, API error code and a user-friendly message.
 */

export const API_URL = (
  process.env.NEXT_PUBLIC_API_URL ??
  (process.env.NODE_ENV === "production"
    ? "https://book-nook-server-site.vercel.app"
    : "http://localhost:5000")
).replace(/\/+$/, "")

/** A book as returned by the API (see 06-API-SPECIFICATION.md). */
export type Book = {
  id: string
  title: string
  author: string
  category: string
  image: string | null
  description: string
  publishedYear: number | null
  totalCopies: number
  availableCopies: number
  isAvailable: boolean
  createdBy: string
  createdByName: string
  createdAt: string
  updatedAt: string
}

/** A borrow record as returned by the API. */
export type Borrow = {
  id: string
  bookId: string
  bookTitle: string
  bookImage: string | null
  userId: string
  userEmail: string
  borrowedAt: string
  dueDate: string
  returnedAt: string | null
  status: "borrowed" | "returned"
  isOverdue: boolean
  createdAt: string
  updatedAt: string
}

export type Pagination = {
  page: number
  limit: number
  total: number
  totalPages: number
}

export type BooksPage = {
  items: Book[]
  pagination: Pagination
}

type ApiSuccess<T> = { success: true; message: string; data: T }
type ApiFailure = {
  success: false
  message: string
  error: { code: string; details?: Record<string, string> }
}

/** Error thrown for failed API calls — carries status + API code for branching. */
export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public code: string,
    public details?: Record<string, string>
  ) {
    super(message)
    this.name = "ApiError"
  }
}

/** Shared request helper: fetches `${API_URL}${path}` and unwraps the envelope. */
async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response
  try {
    res = await fetch(`${API_URL}${path}`, { cache: "no-store", ...init })
  } catch {
    // Network error: server down, wrong API_URL, no internet…
    throw new ApiError(
      "Could not reach the BookNook server. Please check your connection and try again.",
      0,
      "NETWORK_ERROR"
    )
  }

  const json = (await res.json().catch(() => null)) as
    | ApiSuccess<T>
    | ApiFailure
    | null

  if (!res.ok || !json || !json.success) {
    const message =
      json && !json.success
        ? json.message
        : "Something went wrong. Please try again."
    const code = json && !json.success ? json.error.code : "REQUEST_FAILED"
    const details = json && !json.success ? json.error.details : undefined
    throw new ApiError(message, res.status, code, details)
  }

  return json.data
}

/** Query options accepted by GET /books. */
export type BooksQuery = {
  search?: string
  category?: string
  available?: boolean
  /** "me" = only the signed-in user's own books (needs a token, see below). */
  createdBy?: "me"
  sort?: "newest" | "oldest" | "title_asc" | "title_desc"
  page?: number
  limit?: number
}

/**
 * GET /books — list/search books.
 * Pass a JWT as `token` only when needed (e.g. createdBy: "me").
 */
export async function fetchBooks(
  query: BooksQuery = {},
  token?: string
): Promise<BooksPage> {
  const params = new URLSearchParams()
  if (query.search) params.set("search", query.search)
  if (query.category) params.set("category", query.category)
  if (query.available !== undefined) {
    params.set("available", String(query.available))
  }
  if (query.createdBy) params.set("createdBy", query.createdBy)
  if (query.sort) params.set("sort", query.sort)
  if (query.page) params.set("page", String(query.page))
  if (query.limit) params.set("limit", String(query.limit))

  const qs = params.toString()
  return request<BooksPage>(
    `/books${qs ? `?${qs}` : ""}`,
    token ? { headers: { Authorization: `Bearer ${token}` } } : undefined
  )
}

/** GET /books/:id — one book's details. Throws ApiError (status 404) when missing. */
export async function fetchBook(id: string): Promise<Book> {
  return request<Book>(`/books/${encodeURIComponent(id)}`)
}

/**
 * Fields the Add / Edit Book form sends. The owner is taken from the JWT by the API.
 * `image: null` clears an existing cover (edit mode); omit/undefined keeps it.
 */
export type BookInput = {
  title: string
  author: string
  category: string
  totalCopies: number
  description?: string
  image?: string | null
}

/**
 * POST /books — create a new book.
 * `token` is the short-lived Better Auth JWT (from authClient.token()).
 * The API sets createdBy / createdByName from the verified token + user record.
 */
export async function createBook(input: BookInput, token: string): Promise<Book> {
  return request<Book>("/books", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(input),
  })
}

/** PATCH /books/:id — update a book. Only the book's owner can do this (API returns 403 otherwise). */
export async function updateBook(
  id: string,
  input: BookInput,
  token: string
): Promise<Book> {
  return request<Book>(`/books/${encodeURIComponent(id)}`, {
    method: "PATCH",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(input),
  })
}

/**
 * DELETE /books/:id — delete a book. Only the owner can do this, and the API
 * refuses (409 BOOK_HAS_ACTIVE_BORROWS) while any copy is out on borrow.
 */
export async function deleteBook(id: string, token: string): Promise<{ id: string }> {
  return request<{ id: string }>(`/books/${encodeURIComponent(id)}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  })
}

/** Query options accepted by GET /borrows. */
export type BorrowsQuery = {
  status?: "active" | "returned" | "all"
  page?: number
  limit?: number
}

export type BorrowsPage = {
  items: Borrow[]
  pagination: Pagination
}

/**
 * GET /borrows — the signed-in user's own borrow records (needs a JWT).
 * The API scopes the list to the token's userId, so only "my" borrows
 * (active or returned history) ever come back.
 */
export async function fetchMyBorrows(
  query: BorrowsQuery = {},
  token: string
): Promise<BorrowsPage> {
  const params = new URLSearchParams()
  if (query.status) params.set("status", query.status)
  if (query.page) params.set("page", String(query.page))
  if (query.limit) params.set("limit", String(query.limit))

  const qs = params.toString()
  return request<BorrowsPage>(`/borrows${qs ? `?${qs}` : ""}`, {
    headers: { Authorization: `Bearer ${token}` },
  })
}

/**
 * DELETE /borrows/:id — return a borrowed copy.
 * Semantically a return: the API marks the record returned (history is kept)
 * and releases the copy. Only the borrower can do this (404 otherwise).
 */
export async function returnBook(borrowId: string, token: string): Promise<Borrow> {
  return request<Borrow>(`/borrows/${encodeURIComponent(borrowId)}`, {
    method: "DELETE",
    headers: { Authorization: `Bearer ${token}` },
  })
}

/**
 * POST /borrows — borrow one available copy of a book.
 * `token` is the short-lived Better Auth JWT (from authClient.token()).
 * The API takes the borrower's identity from the token, never from the body.
 */
export async function borrowBook(bookId: string, token: string): Promise<Borrow> {
  return request<Borrow>("/borrows", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ bookId }),
  })
}
