"use client"

import * as React from "react"
import { CheckCircle2, ImageIcon, LoaderCircle, Upload, X } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"

const MAX_IMAGE_BYTES = 5 * 1024 * 1024 // 5 MB (same limit as the server route)
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"]

type PhotoFieldProps = {
  /** id for the hidden file input (Label htmlFor points to it) */
  id: string
  /** Hosted photo URL (empty until the user uploads an image) */
  value: string
  onValueChange: (value: string) => void
}

/**
 * Photo upload field for the Register form (upload-only — no URL input).
 *
 * Flow: click "Upload photo" → choose an image from the computer →
 * POST /api/uploads/avatar → server sends it to imgbb → the returned URL
 * is stored in the form state (`onValueChange`) and shown in the large
 * preview below.
 *
 * The browser never sees the imgbb API key; only our server holds it.
 */
function PhotoField({ id, value, onValueChange }: PhotoFieldProps) {
  const fileInputRef = React.useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  // Remember which URL failed to load so the fallback icon is shown instead.
  const [failedUrl, setFailedUrl] = React.useState<string | null>(null)

  const showPreview = Boolean(value) && failedUrl !== value

  async function handleFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    // Reset the input so picking the same file again still fires onChange.
    event.target.value = ""
    if (!file) return

    setError(null)

    // Quick client-side checks — the server validates again.
    if (!ALLOWED_TYPES.includes(file.type)) {
      const message = "Unsupported image type. Use JPG, PNG or WebP."
      setError(message)
      toast.error("Upload failed", { description: message })
      return
    }
    if (file.size > MAX_IMAGE_BYTES) {
      const message = "Image is too large. Maximum size is 5 MB."
      setError(message)
      toast.error("Upload failed", { description: message })
      return
    }

    setUploading(true)
    try {
      const body = new FormData()
      body.append("file", file)

      const res = await fetch("/api/uploads/avatar", { method: "POST", body })
      const json = await res.json().catch(() => null)

      if (!res.ok || !json?.success) {
        const message =
          json?.message ?? "Image upload failed. Please try again."
        setError(message)
        toast.error("Upload failed", { description: message })
        return
      }

      // Success: keep the hosted imgbb URL in the form state.
      // The preview box below immediately shows the uploaded photo.
      onValueChange(json.data.url)
      toast.success("Photo uploaded", {
        description: "Check the preview — your photo is ready.",
      })
    } catch {
      const message = "Could not reach the upload service. Please try again."
      setError(message)
      toast.error("Upload failed", { description: message })
    } finally {
      setUploading(false)
    }
  }

  function handleRemove() {
    setError(null)
    onValueChange("")
  }

  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>Photo (optional)</Label>

      <div className="flex items-center gap-4">
        {/* Large preview: uploaded photo, or a placeholder box before upload */}
        <div
          className="relative flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-full border bg-muted"
          aria-live="polite"
        >
          {showPreview ? (
            // eslint-disable-next-line @next/next/no-img-element -- remote imgbb URL; plain img avoids next/image host config
            <img
              key={value}
              src={value}
              alt="Uploaded photo preview"
              className="size-full object-cover"
              onError={() => setFailedUrl(value)}
            />
          ) : (
            <ImageIcon className="size-8 text-muted-foreground" aria-hidden="true" />
          )}
          {/* Spinner overlay while uploading */}
          {uploading ? (
            <div className="absolute inset-0 flex items-center justify-center bg-background/70">
              <LoaderCircle className="size-6 animate-spin text-foreground" aria-hidden="true" />
            </div>
          ) : null}
        </div>

        <div className="flex min-w-0 flex-1 flex-col items-start gap-2">
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
            >
              {uploading ? (
                <LoaderCircle className="animate-spin" aria-hidden="true" />
              ) : (
                <Upload aria-hidden="true" />
              )}
              {uploading ? "Uploading…" : value ? "Change photo" : "Upload photo"}
            </Button>

            {value && !uploading ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleRemove}
              >
                <X aria-hidden="true" /> Remove
              </Button>
            ) : null}
          </div>

          {/* Status / hint text under the buttons */}
          {value && !uploading && !error ? (
            <p className="flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400" role="status">
              <CheckCircle2 className="size-3.5 shrink-0" aria-hidden="true" />
              Photo uploaded — it will appear on your profile and navbar.
            </p>
          ) : error ? (
            <p className="text-xs text-destructive" role="alert">
              {error}
            </p>
          ) : (
            <p className="text-xs text-muted-foreground">
              JPG, PNG or WebP — max 5 MB.
            </p>
          )}

          {/* Hidden native file input, triggered by the Upload button / Label */}
          <input
            id={id}
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            onChange={handleFile}
          />
        </div>
      </div>
    </div>
  )
}

export { PhotoField }
