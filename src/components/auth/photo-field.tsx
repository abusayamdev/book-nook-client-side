"use client"

import * as React from "react"
import { ImageIcon, LoaderCircle, Upload } from "lucide-react"
import { toast } from "sonner"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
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
 * is stored in the form state (`onValueChange`) and shown as a preview.
 *
 * The browser never sees the imgbb API key; only our server holds it.
 */
function PhotoField({ id, value, onValueChange }: PhotoFieldProps) {
  const fileInputRef = React.useRef<HTMLInputElement>(null)
  const [uploading, setUploading] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)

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
      onValueChange(json.data.url)
      toast.success("Photo uploaded", {
        description: "Your photo will be shown on your account.",
      })
    } catch {
      const message = "Could not reach the upload service. Please try again."
      setError(message)
      toast.error("Upload failed", { description: message })
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>Photo (optional)</Label>
      <div className="flex items-center gap-3">
        {/* Preview of the uploaded photo (or a placeholder icon) */}
        <Avatar size="lg">
          {value ? <AvatarImage src={value} alt="Photo preview" /> : null}
          <AvatarFallback delay={0}>
            <ImageIcon className="size-4" aria-hidden="true" />
          </AvatarFallback>
        </Avatar>

        <div className="flex min-w-0 flex-1 flex-col items-start gap-1.5">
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
          {error ? (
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
