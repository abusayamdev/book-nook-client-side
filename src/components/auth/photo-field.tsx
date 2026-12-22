"use client"

import * as React from "react"
import { ImageIcon, LoaderCircle, Upload } from "lucide-react"
import { toast } from "sonner"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

const MAX_IMAGE_BYTES = 5 * 1024 * 1024 // 5 MB (same limit as the server route)
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"]

type PhotoFieldProps = {
  /** id of the URL input (Label htmlFor) */
  id: string
  /** current photo URL — pasted link or the imgbb URL after an upload */
  value: string
  onValueChange: (value: string) => void
  /** true when the URL field has a validation error */
  invalid?: boolean
}

/**
 * Profile photo field for the Register form.
 *
 * Two ways to set the photo:
 *  1. paste an image URL, or
 *  2. click "Upload" → pick an image from the computer → the file goes to
 *     our server route (/api/uploads/avatar) → imgbb → the returned URL
 *     is written into the same field.
 *
 * The browser never sees the imgbb API key; only our server holds it.
 */
function PhotoField({ id, value, onValueChange, invalid }: PhotoFieldProps) {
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

      // Success: put the hosted imgbb URL into the Photo URL field.
      onValueChange(json.data.url)
      toast.success("Photo uploaded", {
        description: "The image URL was filled in below.",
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
      <Label htmlFor={id}>Photo URL</Label>
      <div className="flex items-start gap-3">
        {/* Live preview of whatever URL is currently in the field */}
        <Avatar size="lg" className="mt-0.5">
          {value.trim() ? <AvatarImage src={value.trim()} alt="Photo preview" /> : null}
          <AvatarFallback delay={0}>
            <ImageIcon className="size-4" aria-hidden="true" />
          </AvatarFallback>
        </Avatar>

        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <div className="flex gap-2">
            <Input
              id={id}
              type="url"
              autoComplete="photo"
              placeholder="https://… (optional)"
              value={value}
              onChange={(event) => onValueChange(event.target.value)}
              aria-invalid={invalid || Boolean(error) ? true : undefined}
              className="min-w-0 flex-1"
            />
            <Button
              type="button"
              variant="outline"
              className="shrink-0"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
            >
              {uploading ? (
                <LoaderCircle className="animate-spin" aria-hidden="true" />
              ) : (
                <Upload aria-hidden="true" />
              )}
              {uploading ? "Uploading…" : "Upload"}
            </Button>
            {/* Hidden native file input, triggered by the Upload button */}
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              className="sr-only"
              aria-label="Choose a photo from your computer"
              onChange={handleFile}
            />
          </div>
          {error ? (
            <p className="text-xs text-destructive" role="alert">
              {error}
            </p>
          ) : (
            <p className="text-xs text-muted-foreground">
              Paste a link or upload an image from your computer (JPG, PNG or
              WebP, max 5 MB).
            </p>
          )}
        </div>
      </div>
    </div>
  )
}

export { PhotoField }
