/**
 * Categories a book can be filed under.
 * Must stay in sync with BOOK_CATEGORIES in api/src/schemas/book.schema.ts
 * (the API rejects anything else with VALIDATION_ERROR).
 */
export const BOOK_CATEGORIES = ["Fiction", "Science", "History", "Kids", "Others"] as const

export type BookCategory = (typeof BOOK_CATEGORIES)[number]
