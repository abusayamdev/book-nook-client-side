import { z } from "zod"

import { BOOK_CATEGORIES } from "@/lib/book-constants"

/**
 * Validation for the Add Book / Edit Book form.
 * Mirrors the API's createBookSchema (api/src/schemas/book.schema.ts) so the
 * user gets instant feedback — the API still validates everything again.
 */
export const bookFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Title is required.")
    .max(200, "Title must be 200 characters or fewer."),
  author: z
    .string()
    .trim()
    .min(1, "Author is required.")
    .max(120, "Author must be 120 characters or fewer."),
  category: z.enum(BOOK_CATEGORIES, "Choose a category."),
  totalCopies: z.coerce
    .number("Total copies must be a number.")
    .int("Total copies must be a whole number.")
    .min(1, "There must be at least 1 copy.")
    .max(999, "Maximum 999 copies."),
  description: z
    .string()
    .trim()
    .max(2000, "Description must be 2000 characters or fewer.")
    .optional(),
  image: z
    .string()
    .trim()
    .max(2048, "Image URL is too long.")
    .optional()
    .or(z.literal("")),
})

export type BookFormValues = z.infer<typeof bookFormSchema>
