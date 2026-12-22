"use client"

import { ImageUploadField } from "@/components/shared/image-upload-field"

type PhotoFieldProps = {
  /** id for the hidden file input (Label htmlFor points to it) */
  id: string
  /** Hosted photo URL (empty until the user uploads an image) */
  value: string
  onValueChange: (value: string) => void
}

/**
 * Profile photo field for the Register form (upload-only — no URL input).
 * A thin wrapper around ImageUploadField with photo-specific texts and a
 * circular preview.
 */
function PhotoField({ id, value, onValueChange }: PhotoFieldProps) {
  return (
    <ImageUploadField
      id={id}
      label="Photo (optional)"
      value={value}
      onValueChange={onValueChange}
      shape="circle"
      previewAlt="Uploaded photo preview"
      uploadLabel="Upload photo"
      changeLabel="Change photo"
      uploadedMessage="Photo uploaded — it will appear on your profile and navbar."
      hint="JPG, PNG or WebP — max 5 MB."
    />
  )
}

export { PhotoField }
