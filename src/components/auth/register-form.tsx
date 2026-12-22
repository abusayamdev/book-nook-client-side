"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, LoaderCircle } from "lucide-react";
import { toast } from "sonner";

import { GoogleIcon } from "@/components/auth/google-icon";
import { getSafeNext } from "@/components/auth/safe-next";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { signIn, signOut, signUp } from "@/lib/auth-client";

function validatePassword(password: string): string | null {
  if (password.length < 6) {
    return "Password must be at least 6 characters long.";
  }
  if (!/[A-Z]/.test(password)) {
    return "Password must contain at least one uppercase letter.";
  }
  if (!/[a-z]/.test(password)) {
    return "Password must contain at least one lowercase letter.";
  }
  return null;
}

function RegisterForm({ googleEnabled }: { googleEnabled: boolean }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = getSafeNext(searchParams.get("next"));

  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [photoUrl, setPhotoUrl] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [passwordError, setPasswordError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const pwError = validatePassword(password);
    setPasswordError(pwError);
    if (pwError) {
      toast.error("Invalid password", { description: pwError });
      return;
    }

    setBusy(true);
    try {
      const { error } = await signUp.email({
        name: name.trim(),
        email,
        password,
        image: photoUrl.trim() || undefined,
      });
      if (error) {
        const message =
          error.message ?? "Registration failed. Please try again.";
        setError(message);
        toast.error("Registration failed", { description: message });
        return;
      }
      // Assignment flow: after registering, go to the Login page signed out.
      await signOut().catch(() => {});
      toast.success("Account created! Please login.");
      router.push("/login");
      router.refresh();
    } catch {
      const message =
        "Could not reach the registration service. Please try again.";
      setError(message);
      toast.error("Registration failed", { description: message });
    } finally {
      setBusy(false);
    }
  }

  async function handleGoogle() {
    setError(null);
    setBusy(true);
    const { error } = await signIn.social({
      provider: "google",
      callbackURL: next,
    });
    if (error) {
      setBusy(false);
      const message =
        error.message ?? "Google sign-up failed. Please try again.";
      setError(message);
      toast.error("Google login failed", { description: message });
    }
    // On success the browser is redirected by the OAuth flow.
  }

  return (
    <div className="flex flex-col gap-5">
      {error ? (
        <Alert variant="destructive">
          <AlertTitle>Registration failed</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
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
          />
        </div>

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
          />
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="register-photo">Photo URL</Label>
          <Input
            id="register-photo"
            type="url"
            autoComplete="photo"
            placeholder="https://… (optional)"
            value={photoUrl}
            onChange={(event) => setPhotoUrl(event.target.value)}
          />
        </div>

        <div className="flex flex-col gap-2">
          <Label htmlFor="register-password">Password</Label>
          <div className="relative">
            <Input
              id="register-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              required
              placeholder="At least 6 characters, upper + lower case"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                if (passwordError)
                  setPasswordError(validatePassword(event.target.value));
              }}
              aria-invalid={passwordError ? true : undefined}
              aria-describedby={
                passwordError ? "register-password-error" : undefined
              }
              className="pr-10"
            />
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              className="absolute top-1/2 right-1 -translate-y-1/2 text-muted-foreground"
              aria-label={showPassword ? "Hide password" : "Show password"}
              onClick={() => setShowPassword((value) => !value)}
            >
              {showPassword ? (
                <EyeOff aria-hidden="true" />
              ) : (
                <Eye aria-hidden="true" />
              )}
            </Button>
          </div>
          {passwordError ? (
            <p
              id="register-password-error"
              role="alert"
              className="text-sm text-destructive"
            >
              {passwordError}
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

      {googleEnabled ? (
        <>
          <div className="flex items-center gap-3">
            <Separator className="flex-1" />
            <span className="text-xs text-muted-foreground">
              or continue with
            </span>
            <Separator className="flex-1" />
          </div>
          <Button
            type="button"
            variant="outline"
            className="w-full"
            disabled={busy}
            onClick={handleGoogle}
          >
            <GoogleIcon className="size-4" />
            Continue with Google
          </Button>
        </>
      ) : null}
    </div>
  );
}

export { RegisterForm };
