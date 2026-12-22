"use client"

import * as React from "react"

import { uploadImage, validateImageFile } from "@/lib/upload"

export type ImageFieldState = {
  /** What the preview should show: an existing hosted URL or a local blob: URL. */
  previewUrl: string | null
  /** true when the user picked a new file that has NOT been uploaded yet. */
  hasPendingFile: boolean
  /** Validation / upload error for this field (shown under the buttons). */
  error: string | null
  /** Keep the chosen file locally (object URL preview). Does NOT upload yet. */
  selectFile: (file: File) => void
  /** Remove the current image (hosted URL or pending file). */
  remove: () => void
  /**
   * Call this when the form is saved: uploads the pending file to imgbb once
   * and returns the final hosted URL (or null when there is no image).
   * Throws (and sets `error`) when the upload fails.
   */
  uploadIfNeeded: () => Promise<string | null>
}

/**
 * State helper for an image input (profile photo / book cover).
 *
 * Why deferred upload: the user picks a file → we show a local preview
 * (URL.createObjectURL) and keep the File in memory. Nothing is sent to
 * imgbb until the form is actually submitted ("Add Book", "Save Changes",
 * "Register"), so abandoning the form never leaves orphan images behind
 * and saving uploads the picture exactly once.
 */
export function useImageField(initialUrl?: string | null): ImageFieldState {
  const [hostedUrl, setHostedUrl] = React.useState(initialUrl ?? "")
  const [pendingFile, setPendingFile] = React.useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = React.useState<string | null>(initialUrl || null)
  const [error, setError] = React.useState<string | null>(null)
  const objectUrlRef = React.useRef<string | null>(null)

  const revokeObjectUrl = React.useCallback(() => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current)
      objectUrlRef.current = null
    }
  }, [])

  // Free the local blob URL when the form unmounts.
  React.useEffect(() => revokeObjectUrl, [revokeObjectUrl])

  const selectFile = React.useCallback(
    (file: File) => {
      const invalid = validateImageFile(file)
      if (invalid) {
        setError(invalid)
        return
      }
      setError(null)
      revokeObjectUrl()
      const localUrl = URL.createObjectURL(file)
      objectUrlRef.current = localUrl
      setPendingFile(file)
      setPreviewUrl(localUrl)
      // The new file replaces any previously hosted image.
      setHostedUrl("")
    },
    [revokeObjectUrl]
  )

  const remove = React.useCallback(() => {
    revokeObjectUrl()
    setPendingFile(null)
    setPreviewUrl(null)
    setHostedUrl("")
    setError(null)
  }, [revokeObjectUrl])

  const uploadIfNeeded = React.useCallback(async (): Promise<string | null> => {
    if (!pendingFile) return hostedUrl || null
    try {
      const url = await uploadImage(pendingFile)
      revokeObjectUrl()
      setPendingFile(null)
      setPreviewUrl(url)
      setHostedUrl(url)
      setError(null)
      return url
    } catch (uploadError) {
      setError(
        uploadError instanceof Error
          ? uploadError.message
          : "Image upload failed. Please try again."
      )
      throw uploadError
    }
  }, [pendingFile, hostedUrl, revokeObjectUrl])

  return {
    previewUrl,
    hasPendingFile: pendingFile !== null,
    error,
    selectFile,
    remove,
    uploadIfNeeded,
  }
}
