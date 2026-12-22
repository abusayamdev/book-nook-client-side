"use client"

import * as React from "react"
import { CheckCircle2, ImageIcon, LoaderCircle, Upload, X } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"

type ImageUploadFieldProps = {
  /** id for the hidden file input (Label htmlFor points to it) */
  id: string
  /** field label above the preview */
  label: string
  /** circle = profile photo, cover = book cover (3:4 rectangle) */
  shape?: "circle" | "cover"
  /** What to preview: hosted image URL or a local blob: URL. null = no image yet */
  previewUrl: string | null
  /** alt text of the preview image */
  previewAlt: string
  /** button text when there is no image yet, e.g. "Upload photo" */
  uploadLabel: string
  /** button text when an image exists, e.g. "Change photo" */
  changeLabel: string
  /** green status line shown while an image is present */
  statusMessage: string
  /** helper line shown before an image is selected */
  hint?: string
  /** validation / upload error message */
  error?: string | null
  /** true while the parent form is uploading this image during submit */
  uploading?: boolean
  /** true while the parent form is busy (disables the controls) */
  disabled?: boolean
  /** Called with the chosen File — the parent keeps it and uploads on save */
  onFileSelect: (file: File) => void
  onRemove: () => void
}

/**
 * Presentational image picker used for the profile photo (Register) and the
 * book cover (Add / Edit Book).
 *
 * It only PREVIEWS the chosen file (local blob URL) — it never uploads on
 * selection. The parent form calls uploadIfNeeded() / uploadImage() when it
 * is actually saved, so the picture goes to imgbb once, at save time.
 */
function ImageUploadField({
  id,
  label,
  shape = "circle",
  previewUrl,
  previewAlt,
  uploadLabel,
  changeLabel,
  statusMessage,
  hint = "JPG, PNG or WebP — max 5 MB.",
  error,
  uploading = false,
  disabled = false,
  onFileSelect,
  onRemove,
}: ImageUploadFieldProps) {
  const fileInputRef = React.useRef<HTMLInputElement>(null)
  // Remember which URL failed to load so the fallback icon is shown instead.
  const [failedUrl, setFailedUrl] = React.useState<string | null>(null)
  const showPreview = Boolean(previewUrl) && failedUrl !== previewUrl

  function handleFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    // Reset the input so picking the same file again still fires onChange.
    event.target.value = ""
    if (file) onFileSelect(file)
  }

  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>

      <div className="flex items-start gap-4">
        {/* Preview: selected image or a placeholder box before selection */}
        <div
          className={cn(
            "relative flex shrink-0 items-center justify-center overflow-hidden border bg-muted",
            shape === "circle" ? "size-24 rounded-full" : "aspect-[3/4] w-24 rounded-xl"
          )}
          aria-live="polite"
        >
          {showPreview && previewUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- preview can be a local blob: URL or a remote imgbb URL
            <img
              key={previewUrl}
              src={previewUrl}
              alt={previewAlt}
              className={cn(
                "size-full",
                shape === "circle" ? "object-cover" : "object-contain"
              )}
              onError={() => setFailedUrl(previewUrl)}
            />
          ) : (
            <ImageIcon
              className={cn("text-muted-foreground", shape === "circle" ? "size-8" : "size-7")}
              aria-hidden="true"
            />
          )}
          {/* Spinner overlay while the image is being uploaded on submit */}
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
              disabled={uploading || disabled}
              onClick={() => fileInputRef.current?.click()}
            >
              {uploading ? (
                <LoaderCircle className="animate-spin" aria-hidden="true" />
              ) : (
                <Upload aria-hidden="true" />
              )}
              {uploading ? "Uploading…" : previewUrl ? changeLabel : uploadLabel}
            </Button>

            {previewUrl && !uploading ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={disabled}
                onClick={onRemove}
              >
                <X aria-hidden="true" /> Remove
              </Button>
            ) : null}
          </div>

          {/* Status / hint text under the buttons */}
          {uploading ? (
            <p className="text-xs text-muted-foreground">Uploading image…</p>
          ) : error ? (
            <p className="text-xs text-destructive" role="alert">
              {error}
            </p>
          ) : showPreview ? (
            <p
              className="flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400"
              role="status"
            >
              <CheckCircle2 className="size-3.5 shrink-0" aria-hidden="true" />
              {statusMessage}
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
