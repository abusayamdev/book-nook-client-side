"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { LoaderCircle } from "lucide-react";
import { toast } from "sonner";

import { GoogleAuthButton } from "@/components/auth/google-auth-button";
import { PasswordInput } from "@/components/auth/password-input";
import { getSafeNext } from "@/components/auth/safe-next";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useRedirectIfSignedIn } from "@/hooks/use-redirect-if-signed-in";
import { signIn } from "@/lib/auth-client";
import { getFieldErrors, loginSchema } from "@/lib/validations/auth";

type LoginFormProps = {
  /** true only when the server has Google OAuth keys configured. */
  googleEnabled: boolean;
};

/**
 * Email/password login form + optional Google sign-in.
 *
 * Flow:
 *  1. User types email + password and presses Login.
 *  2. zod validates the fields (shared loginSchema).
 *  3. Better Auth `signIn.email` checks the credentials and sets the session cookie.
 *  4. On success → toast + go to `?next=` (the page they originally wanted)
 *     or the home page. On failure → inline error + error toast.
 */
function LoginForm({ googleEnabled }: LoginFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  // `?next=` comes from the proxy redirect (e.g. /login?next=/my-books).
  // getSafeNext blocks external URLs so it cannot be abused as an open redirect.
  const next = getSafeNext(searchParams.get("next"));

  // A user who is already signed in should not see the login form again.
  useRedirectIfSignedIn(next);

  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [fieldErrors, setFieldErrors] = React.useState<Record<string, string>>(
    {},
  );
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);

  // ---------------------------------------------------------------
  // Email + password login
  // ---------------------------------------------------------------
  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    // Step 1 — validate the form values.
    const parsed = loginSchema.safeParse({ email, password });
    if (!parsed.success) {
      const errors = getFieldErrors(parsed.error);
      setFieldErrors(errors);
      toast.error("Please check the form", {
        description: Object.values(errors)[0],
      });
      return;
    }
    setFieldErrors({});

    // Step 2 — ask Better Auth to verify the credentials.
    setBusy(true);
    try {
      const { error: authError } = await signIn.email({
        email: parsed.data.email,
        password: parsed.data.password,
      });

      if (authError) {
        const message =
          authError.message ?? "Invalid email or password. Please try again.";
        setError(message);
        toast.error("Login failed", { description: message });
        return;
      }

      // Step 3 — success: show a toast and go to the wanted page.
      toast.success("Welcome back to BookNook!");
      router.push(next);
      router.refresh();
    } catch {
      // Network error (server down, no internet, …)
      const message = "Could not reach the login service. Please try again.";
      setError(message);
      toast.error("Login failed", { description: message });
    } finally {
      setBusy(false);
    }
  }

  // ---------------------------------------------------------------
  // Google login (OAuth redirect flow)
  // ---------------------------------------------------------------
  async function handleGoogle() {
    setError(null);

    // Google keys are optional in .env.local — tell the user how to enable it.
    if (!googleEnabled) {
      toast.info("Google login is not configured yet", {
        description:
          "Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to web/.env.local, then restart the dev server.",
      });
      return;
    }

    setBusy(true);
    // On success Better Auth redirects the browser to Google and back to
    // `/api/auth/callback/google`; only failures return here.
    const { error: authError } = await signIn.social({
      provider: "google",
      callbackURL: next,
    });
    if (authError) {
      setBusy(false);
      const message =
        authError.message ?? "Google sign-in failed. Please try again.";
      setError(message);
      toast.error("Google login failed", { description: message });
    }
  }

  return (
    <div className="flex flex-col gap-5">
      {/* General error banner (wrong password, network error, …) */}
      {error ? (
        <Alert variant="destructive">
          <AlertTitle>Login failed</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
        {/* Email */}
        <div className="flex flex-col gap-2">
          <Label htmlFor="login-email">Email</Label>
          <Input
            id="login-email"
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

        {/* Password + "Forget password?" link */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="login-password">Password</Label>
            <Button
              type="button"
              variant="link"
              size="sm"
              className="h-auto px-0 text-xs"
              onClick={() =>
                // Password reset is intentionally not implemented (assignment).
                toast.info("Password reset is not available right now", {
                  description:
                    "Please contact BookNook support if you are locked out.",
                })
              }
            >
              Forget password?
            </Button>
          </div>
          <PasswordInput
            id="login-password"
            value={password}
            onValueChange={setPassword}
            placeholder="Your password"
            autoComplete="current-password"
            invalid={Boolean(fieldErrors.password)}
          />
          {fieldErrors.password ? (
            <p className="text-sm text-destructive">{fieldErrors.password}</p>
          ) : null}
        </div>

        <Button type="submit" className="w-full" disabled={busy}>
          {busy ? (
            <LoaderCircle className="animate-spin" aria-hidden="true" />
          ) : null}
          {busy ? "Logging in…" : "Login"}
        </Button>
      </form>

      {/* Google login */}
      <GoogleAuthButton onClick={handleGoogle} disabled={busy} />
    </div>
  );
}

export { LoginForm };
