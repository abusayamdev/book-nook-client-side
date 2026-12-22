/**
 * Browser helper for uploading an image (profile photo or book cover).
 *
 * The file is sent to our own Next.js route `POST /api/uploads/image`, which
 * validates it again, uploads it to imgbb with the server-only API key and
 * returns the hosted URL. Nothing about imgbb (or its key) lives in the browser.
 */

/** Same limits as the server route — checked here first for a quick error. */
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024 // 5 MB
export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"]

/** Returns an error message when the file is not an accepted image, else null. */
export function validateImageFile(file: File): string | null {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
    return "Unsupported image type. Use JPG, PNG or WebP."
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return "Image is too large. Maximum size is 5 MB."
  }
  return null
}

/**
 * Upload an image file and return its hosted (imgbb) URL.
 * Throws an Error with a user-friendly message when anything fails.
 */
export async function uploadImage(file: File): Promise<string> {
  const invalid = validateImageFile(file)
  if (invalid) throw new Error(invalid)

  const body = new FormData()
  body.append("file", file)

  let res: Response
  try {
    res = await fetch("/api/uploads/image", { method: "POST", body })
  } catch {
    throw new Error("Could not reach the upload service. Please try again.")
  }

  const json = (await res.json().catch(() => null)) as
    | { success: true; data: { url: string } }
    | { success: false; message?: string }
    | null

  if (!res.ok || !json || !json.success || !json.data?.url) {
    throw new Error(
      (json && !json.success && json.message) || "Image upload failed. Please try again."
    )
  }

  return json.data.url
}
