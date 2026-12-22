"use client"

import * as React from "react"
import { CheckCircle2, ImageIcon, LoaderCircle, Upload, X } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { uploadImage } from "@/lib/upload"
import { cn } from "@/lib/utils"

type ImageUploadFieldProps = {
  /** id for the hidden file input (Label htmlFor points to it) */
  id: string
  /** field label above the preview */
  label: string
  /** Hosted image URL (empty until something is uploaded) */
  value: string
  onValueChange: (value: string) => void
  /** circle = profile photo, cover = book cover (3:4 rectangle) */
  shape?: "circle" | "cover"
  /** alt text of the preview image */
  previewAlt: string
  /** button text when there is no image yet, e.g. "Upload photo" */
  uploadLabel: string
  /** button text when an image exists, e.g. "Change photo" */
  changeLabel: string
  /** green status line shown after a successful upload */
  uploadedMessage: string
  /** helper line shown before upload / when there is an error */
  hint?: string
}

/**
 * Generic "pick an image from your computer" field used for the profile photo
 * (Register) and the book cover (Add / Edit Book).
 *
 * Flow: click the upload button → choose a JPG/PNG/WebP (max 5 MB) →
 * uploadImage() → POST /api/uploads/image (our server → imgbb) → the returned
 * URL is written to the form state and shown in the preview box.
 */
function ImageUploadField({
  id,
  label,
  value,
  onValueChange,
  shape = "circle",
  previewAlt,
  uploadLabel,
  changeLabel,
  uploadedMessage,
  hint = "JPG, PNG or WebP — max 5 MB.",
}: ImageUploadFieldProps) {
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
    setUploading(true)
    try {
      const url = await uploadImage(file)
      onValueChange(url)
      toast.success("Image uploaded", { description: uploadedMessage })
    } catch (uploadError) {
      const message =
        uploadError instanceof Error
          ? uploadError.message
          : "Image upload failed. Please try again."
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
      <Label htmlFor={id}>{label}</Label>

      <div className="flex items-start gap-4">
        {/* Preview: uploaded image, or a placeholder box before upload */}
        <div
          className={cn(
            "relative flex shrink-0 items-center justify-center overflow-hidden border bg-muted",
            shape === "circle" ? "size-24 rounded-full" : "aspect-[3/4] w-24 rounded-xl"
          )}
          aria-live="polite"
        >
          {showPreview ? (
            // eslint-disable-next-line @next/next/no-img-element -- remote imgbb URL; plain img avoids next/image host config
            <img
              key={value}
              src={value}
              alt={previewAlt}
              className="size-full object-cover"
              onError={() => setFailedUrl(value)}
            />
          ) : (
            <ImageIcon
              className={cn("text-muted-foreground", shape === "circle" ? "size-8" : "size-7")}
              aria-hidden="true"
            />
          )}
          {/* Spinner overlay while uploading */}
          {uploading ? (
            <div className="absolute inset-0 flex items-center justify-center bg-background/70">
              <LoaderCircle className="size-5 animate-spin text-foreground" aria-hidden="true" />
            </div>
          ) : null}
        </div>

        <div className="flex min-w-0 flex-1 flex-col items-start gap-2 pt-0.5">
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
              {uploading ? "Uploading…" : value ? changeLabel : uploadLabel}
            </Button>

            {value && !uploading ? (
              <Button type="button" variant="ghost" size="sm" onClick={handleRemove}>
                <X aria-hidden="true" /> Remove
              </Button>
            ) : null}
          </div>

          {value && !uploading && !error ? (
            <p
              className="flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400"
              role="status"
            >
              <CheckCircle2 className="size-3.5 shrink-0" aria-hidden="true" />
              {uploadedMessage}
            </p>
          ) : error ? (
            <p className="text-xs text-destructive" role="alert">
              {error}
            </p>
          ) : (
            <p className="text-xs text-muted-foreground">{hint}</p>
          )}

          {/* Hidden native file input, triggered by the upload button / label */}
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

export { ImageUploadField }
