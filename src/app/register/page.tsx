import { Suspense } from "react"
import type { Metadata } from "next"
import Link from "next/link"
import { BookOpen } from "lucide-react"

import { RegisterForm } from "@/components/auth/register-form"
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
  title: "BookNook | Register",
  description: "Create a BookNook account to add and borrow books.",
}

/**
 * /register page (Server Component).
 *
 * Renders the page shell; `<RegisterForm />` (a Client Component) holds
 * the form state and calls Better Auth's signUp API.
 */
export default function RegisterPage() {
  // Boolean only — the Google client id/secret stay on the server.
  const googleEnabled = isGoogleLoginEnabled()

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-12">
      {/* Page heading */}
      <div className="mb-6 flex flex-col items-center gap-3 text-center">
        <span className="flex size-11 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
          <BookOpen className="size-6" aria-hidden="true" />
        </span>
        <div className="flex flex-col gap-1.5">
          <h1 className="text-2xl font-bold tracking-tight">Join BookNook</h1>
          <p className="text-sm text-muted-foreground">
            Create an account to add books and borrow from the community.
          </p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Register</CardTitle>
          <CardDescription>
            Fill in your details to create your account.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {/* RegisterForm reads `?next=` → needs Suspense (see login page). */}
          <Suspense>
            <RegisterForm googleEnabled={googleEnabled} />
          </Suspense>
        </CardContent>
        <CardFooter className="justify-center gap-1 text-sm text-muted-foreground">
          {/* Wrapped in a span: flex containers collapse bare whitespace between items. */}
          <span>Already have an account?</span>
          <Link
            href="/login"
            className="font-medium text-foreground underline underline-offset-4 hover:no-underline"
          >
            Login
          </Link>
        </CardFooter>
      </Card>
    </main>
  )
}
