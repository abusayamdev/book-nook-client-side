/**
 * Browser-side client for the BookNook Express API (the `api/` folder).
 *
 * The API base URL comes from NEXT_PUBLIC_API_URL (e.g. http://localhost:5000).
 * Every endpoint answers with the same envelope:
 *   success: { success: true,  message, data }
 *   failure: { success: false, message, error: { code, details? } }
 * This module unwraps that envelope and throws an Error with the API's
 * message, so UI components can simply try/catch (or .catch) and show it.
 */

export const API_URL = (
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000"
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

/** Query options accepted by GET /books. */
export type BooksQuery = {
  search?: string
  category?: string
  available?: boolean
  sort?: "newest" | "oldest" | "title_asc" | "title_desc"
  page?: number
  limit?: number
}

/** GET /books — list/search books. Throws an Error with a user-friendly message on failure. */
export async function fetchBooks(query: BooksQuery = {}): Promise<BooksPage> {
  const url = new URL(`${API_URL}/books`)
  if (query.search) url.searchParams.set("search", query.search)
  if (query.category) url.searchParams.set("category", query.category)
  if (query.available !== undefined) {
    url.searchParams.set("available", String(query.available))
  }
  if (query.sort) url.searchParams.set("sort", query.sort)
  if (query.page) url.searchParams.set("page", String(query.page))
  if (query.limit) url.searchParams.set("limit", String(query.limit))

  let res: Response
  try {
    res = await fetch(url, { cache: "no-store" })
  } catch {
    // Network error: server down, wrong API_URL, no internet…
    throw new Error(
      "Could not reach the BookNook server. Please check your connection and try again."
    )
  }

  const json = (await res.json().catch(() => null)) as
    | ApiSuccess<BooksPage>
    | ApiFailure
    | null

  if (!res.ok || !json || !json.success) {
    throw new Error(
      json && !json.success ? json.message : "Could not load books. Please try again."
    )
  }

  return json.data
}
