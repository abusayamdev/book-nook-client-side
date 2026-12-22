"use client"

import * as React from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { LoaderCircle } from "lucide-react"
import { toast } from "sonner"

import { GoogleAuthButton } from "@/components/auth/google-auth-button"
import { PasswordInput } from "@/components/auth/password-input"
import { PhotoField } from "@/components/auth/photo-field"
import { getSafeNext } from "@/components/auth/safe-next"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { signIn, signOut, signUp } from "@/lib/auth-client"
import { getFieldErrors, registerSchema } from "@/lib/validations/auth"

type RegisterFormProps = {
  /** true only when the server has Google OAuth keys configured. */
  googleEnabled: boolean
}

/**
 * Registration form (name, email, photo URL, password) + Google sign-up.
 *
 * Flow:
 *  1. User fills the form and presses Register.
 *  2. zod validates the fields (registerSchema → name, email, photo URL,
 *     password policy: >= 6 chars, upper + lower case).
 *  3. Better Auth `signUp.email` creates the user in MongoDB.
 *  4. On success → sign the new user out (assignment wants a manual login)
 *     → redirect to /login. On failure → inline errors + error toast.
 */
function RegisterForm({ googleEnabled }: RegisterFormProps) {
  const router = useRouter()
  const searchParams = useSearchParams()

  // Where the OAuth flow should land after a successful Google sign-up.
  const next = getSafeNext(searchParams.get("next"))

  const [name, setName] = React.useState("")
  const [email, setEmail] = React.useState("")
  const [photoUrl, setPhotoUrl] = React.useState("")
  const [password, setPassword] = React.useState("")
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>({})
  const [error, setError] = React.useState<string | null>(null)
  const [busy, setBusy] = React.useState(false)

  // ---------------------------------------------------------------
  // Email + password registration
  // ---------------------------------------------------------------
  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    // Step 1 — validate the form values (password rules live in the schema).
    const parsed = registerSchema.safeParse({ name, email, photoUrl, password })
    if (!parsed.success) {
      const errors = getFieldErrors(parsed.error)
      setFieldErrors(errors)
      toast.error("Please fix the form", {
        description: Object.values(errors)[0],
      })
      return
    }
    setFieldErrors({})

    // Step 2 — create the account with Better Auth.
    setBusy(true)
    try {
      const { error: authError } = await signUp.email({
        name: parsed.data.name,
        email: parsed.data.email,
        password: parsed.data.password,
        // photoUrl is optional; omit it when the field is empty.
        image: parsed.data.photoUrl || undefined,
      })

      if (authError) {
        const message =
          authError.message ?? "Registration failed. Please try again."
        setError(message)
        toast.error("Registration failed", { description: message })
        return
      }

      // Step 3 — success. Better Auth signs the new user in automatically,
      // but the assignment wants them to log in manually from /login.
      await signOut().catch(() => {})
      toast.success("Account created! Please login.")
      router.push("/login")
      router.refresh()
    } catch {
      // Network error (server down, no internet, …)
      const message = "Could not reach the registration service. Please try again."
      setError(message)
      toast.error("Registration failed", { description: message })
    } finally {
      setBusy(false)
    }
  }

  // ---------------------------------------------------------------
  // Google sign-up (OAuth redirect flow)
  // ---------------------------------------------------------------
  async function handleGoogle() {
    setError(null)

    if (!googleEnabled) {
      toast.info("Google login is not configured yet", {
        description:
          "Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to web/.env.local, then restart the dev server.",
      })
      return
    }

    setBusy(true)
    // On success Better Auth redirects to Google and back to
    // `/api/auth/callback/google`; only failures return here.
    const { error: authError } = await signIn.social({
      provider: "google",
      callbackURL: next,
    })
    if (authError) {
      setBusy(false)
      const message =
        authError.message ?? "Google sign-up failed. Please try again."
      setError(message)
      toast.error("Google login failed", { description: message })
    }
  }

  return (
    <div className="flex flex-col gap-5">
      {/* General error banner (duplicate email, network error, …) */}
      {error ? (
        <Alert variant="destructive">
          <AlertTitle>Registration failed</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        {/* Name */}
        <div className="flex flex-col gap-2">
          <Label htmlFor="register-name">Name</Label>
          <Input
            id="register-name"
            type="text"
            autoComplete="name"
            required
            placeholder="Your full name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            aria-invalid={fieldErrors.name ? true : undefined}
          />
          {fieldErrors.name ? (
            <p className="text-sm text-destructive">{fieldErrors.name}</p>
          ) : null}
        </div>

        {/* Email */}
        <div className="flex flex-col gap-2">
          <Label htmlFor="register-email">Email</Label>
          <Input
            id="register-email"
            type="email"
            autoComplete="email"
            required
            placeholder="you@example.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            aria-invalid={fieldErrors.email ? true : undefined}
          />
          {fieldErrors.email ? (
            <p className="text-sm text-destructive">{fieldErrors.email}</p>
          ) : null}
        </div>

        {/* Photo: paste an image URL or upload from the computer (imgbb) */}
        <div className="flex flex-col gap-2">
          <PhotoField
            id="register-photo"
            value={photoUrl}
            onValueChange={(value) => {
              setPhotoUrl(value)
              // typing / uploading a new value clears the old URL error
              if (fieldErrors.photoUrl) {
                setFieldErrors((previous) => {
                  const next = { ...previous }
                  delete next.photoUrl
                  return next
                })
              }
            }}
            invalid={Boolean(fieldErrors.photoUrl)}
          />
          {fieldErrors.photoUrl ? (
            <p className="text-sm text-destructive">{fieldErrors.photoUrl}</p>
          ) : null}
        </div>

        {/* Password */}
        <div className="flex flex-col gap-2">
          <Label htmlFor="register-password">Password</Label>
          <PasswordInput
            id="register-password"
            value={password}
            onValueChange={setPassword}
            placeholder="At least 6 characters, upper + lower case"
            autoComplete="new-password"
            invalid={Boolean(fieldErrors.password)}
            errorId={fieldErrors.password ? "register-password-error" : undefined}
          />
          {fieldErrors.password ? (
            <p
              id="register-password-error"
              role="alert"
              className="text-sm text-destructive"
            >
              {fieldErrors.password}
            </p>
          ) : (
            <p className="text-xs text-muted-foreground">
              Must be at least 6 characters with one uppercase and one lowercase
              letter.
            </p>
          )}
        </div>

        <Button type="submit" className="w-full" disabled={busy}>
          {busy ? (
            <LoaderCircle className="animate-spin" aria-hidden="true" />
          ) : null}
          {busy ? "Creating account…" : "Register"}
        </Button>
      </form>

      {/* Google sign-up */}
      <GoogleAuthButton onClick={handleGoogle} disabled={busy} />
    </div>
  )
}

export { RegisterForm }
