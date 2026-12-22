import { Suspense } from "react"
import type { Metadata } from "next"
import Link from "next/link"
import { BookOpen } from "lucide-react"

import { LoginForm } from "@/components/auth/login-form"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { isGoogleLoginEnabled } from "@/lib/auth-config"

export const metadata: Metadata = {
  title: "BookNook | Login",
  description: "Login to BookNook to borrow and share books.",
}

/**
 * /login page (Server Component).
 *
 * It only renders the layout; the interactive form lives in
 * `<LoginForm />` (a Client Component).
 *
 * `googleEnabled` is just a boolean — whether the server has Google OAuth
 * keys configured. The keys themselves never reach the browser.
 */
export default function LoginPage() {
  const googleEnabled = isGoogleLoginEnabled()

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-12">
      {/* Page heading */}
      <div className="mb-6 flex flex-col items-center gap-3 text-center">
        <span className="flex size-11 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
          <BookOpen className="size-6" aria-hidden="true" />
        </span>
        <div className="flex flex-col gap-1.5">
          <h1 className="text-2xl font-bold tracking-tight">Welcome back</h1>
          <p className="text-sm text-muted-foreground">
            Login to borrow books and manage your library.
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Login</CardTitle>
          <CardDescription>
            Enter your email and password to continue.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {/*
            LoginForm reads `?next=` with useSearchParams(), so it needs a
            Suspense boundary around it (Next.js requirement for static pages).
          */}
          <Suspense>
            <LoginForm googleEnabled={googleEnabled} />
          </Suspense>
        </CardContent>
        <CardFooter className="justify-center gap-1 text-sm text-muted-foreground">
          {/* Wrapped in a span: flex containers collapse bare whitespace between items. */}
          <span>New to BookNook?</span>
          <Link
            href="/register"
            className="font-medium text-foreground underline underline-offset-4 hover:no-underline"
          >
            Create an account
          </Link>
        </CardFooter>
      </Card>
    </main>
  )
}
