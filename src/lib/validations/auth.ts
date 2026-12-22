import { z } from "zod"

/**
 * Validation rules for the authentication forms.
 *
 * Keeping the rules here (instead of inside the form components) means:
 *  - the Login and Register forms use the exact same definitions,
 *  - a future form can import the same schema without copy-paste,
 *  - error messages live in one place.
 */

/** Email: trim spaces, lowercase, then check the email format. */
export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email("Enter a valid email address."))

/**
 * Password policy (from the assignment):
 *  - at least 6 characters
 *  - at least one uppercase letter (A–Z)
 *  - at least one lowercase letter (a–z)
 */
export const passwordSchema = z
  .string()
  .min(6, "Password must be at least 6 characters long.")
  .regex(/[A-Z]/, "Password must contain at least one uppercase letter.")
  .regex(/[a-z]/, "Password must contain at least one lowercase letter.")

/** Login form: email + password only. */
export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required."),
})

/** Register form: name, email, optional photo URL, and a valid password. */
export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters.")
    .max(80, "Name must be 80 characters or fewer."),
  email: emailSchema,
  photoUrl: z
    .union([
      z.literal(""), // empty string means "no photo URL provided"
      z.string().trim().pipe(z.url("Photo URL must be a valid URL.")),
    ])
    .optional(),
  password: passwordSchema,
})

export type LoginValues = z.infer<typeof loginSchema>
export type RegisterValues = z.infer<typeof registerSchema>

/**
 * Turn a Zod error into a simple { fieldName: firstMessage } map.
 * Forms use this to show a message under the matching input.
 */
export function getFieldErrors(error: z.ZodError): Record<string, string> {
  const errors: Record<string, string> = {}
  for (const issue of error.issues) {
    const field = issue.path.join(".") || "form"
    if (!(field in errors)) errors[field] = issue.message
  }
  return errors
}
