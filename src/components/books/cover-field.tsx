"use client"

import { ImageUploadField } from "@/components/shared/image-upload-field"

type CoverFieldProps = {
  /** id for the hidden file input (Label htmlFor points to it) */
  id: string
  /** Hosted cover image URL (empty until an image is uploaded) */
  value: string
  onValueChange: (value: string) => void
}

/**
 * Book cover field for the Add / Edit Book form.
 * Same upload pipeline as the profile photo (computer → /api/uploads/image →
 * imgbb) with a 3:4 book-cover preview instead of a circle.
 */
function CoverField({ id, value, onValueChange }: CoverFieldProps) {
  return (
    <ImageUploadField
      id={id}
      label="Book Image"
      value={value}
      onValueChange={onValueChange}
      shape="cover"
      previewAlt="Book cover preview"
      uploadLabel="Upload cover"
      changeLabel="Change cover"
      uploadedMessage="Cover uploaded — it will be shown on the book card."
      hint="JPG, PNG or WebP — max 5 MB. Optional — a placeholder is shown if empty."
    />
  )
}

export { CoverField }
