import { NextResponse } from "next/server"

/**
 * POST /api/uploads/image
 *
 * Uploads an image to imgbb and returns the hosted image URL.
 * Used for both the profile photo (Register) and book covers (Add / Edit Book).
 *
 * Why a server route instead of calling imgbb from the browser?
 *  - the imgbb API key (IMGBB_API_KEY) must stay on the server;
 *  - file type / size are validated before anything is sent to imgbb.
 *
 * Request : multipart/form-data with a `file` field (JPG, PNG or WebP, <= 5 MB)
 * Response: { success, message, data: { url } }  (same envelope as the API)
 */

const MAX_IMAGE_BYTES = 5 * 1024 * 1024 // 5 MB
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"]

function errorResponse(status: number, code: string, message: string) {
  return NextResponse.json(
    { success: false, message, error: { code } },
    { status }
  )
}

export async function POST(request: Request) {
  const apiKey = process.env.IMGBB_API_KEY

  // 1) imgbb key must be configured on the server.
  if (!apiKey) {
    return errorResponse(
      503,
      "UPLOAD_NOT_CONFIGURED",
      "Image upload is not configured yet. Add IMGBB_API_KEY to web/.env.local and restart the server."
    )
  }

  // 2) Read the multipart form body.
  let form: FormData
  try {
    form = await request.formData()
  } catch {
    return errorResponse(400, "VALIDATION_ERROR", "Expected multipart/form-data with a file field.")
  }

  const file = form.get("file")
  if (!(file instanceof File)) {
    return errorResponse(400, "VALIDATION_ERROR", "No image file received.")
  }

  // 3) Validate type and size before uploading.
  if (!ALLOWED_TYPES.includes(file.type)) {
    return errorResponse(415, "UNSUPPORTED_MEDIA_TYPE", "Unsupported image type. Use JPG, PNG or WebP.")
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return errorResponse(413, "PAYLOAD_TOO_LARGE", "Image is too large. Maximum size is 5 MB.")
  }

  // 4) Send the image to imgbb as base64 (imgbb's upload format).
  try {
    const base64 = Buffer.from(await file.arrayBuffer()).toString("base64")
    const imgbbBody = new FormData()
    imgbbBody.append("image", base64)

    const imgbbRes = await fetch(
      `https://api.imgbb.com/1/upload?key=${encodeURIComponent(apiKey)}`,
      { method: "POST", body: imgbbBody, cache: "no-store" }
    )
    const imgbbJson = (await imgbbRes.json().catch(() => null)) as
      | { success?: boolean; data?: { url?: string }; error?: { message?: string } }
      | null

    if (!imgbbRes.ok || !imgbbJson?.success || !imgbbJson.data?.url) {
      // Log the reason server-side and pass imgbb's message to the client
      // (e.g. "You have been forbidden to use this website." = IP/account block).
      const upstream = imgbbJson?.error?.message ?? "unknown error"
      console.error("[uploads/image] imgbb upload failed:", imgbbRes.status, upstream)
      return errorResponse(
        502,
        "UPLOAD_FAILED",
        `imgbb rejected the upload: ${upstream}`
      )
    }

    return NextResponse.json(
      { success: true, message: "Image uploaded", data: { url: imgbbJson.data.url } },
      { status: 201 }
    )
  } catch (error) {
    console.error(
      "[uploads/image] unexpected error:",
      error instanceof Error ? error.message : error
    )
    return errorResponse(502, "UPLOAD_FAILED", "Image upload failed. Please try again.")
  }
}
