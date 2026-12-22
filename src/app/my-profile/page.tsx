"use client"

import Link from "next/link"
import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { History, Library, LoaderCircle, Mail, User } from "lucide-react"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { buttonVariants } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { useSession } from "@/lib/auth-client"
import { cn } from "@/lib/utils"

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("")
}

/**
 * /my-profile — shows the signed-in user's name, email and photo.
 *
 * `useSession()` asks Better Auth for the real session (not just the cookie).
 * While it loads we show a spinner; if there is no valid session we send
 * the visitor to /login (the proxy only checks that a cookie exists).
 */
export default function MyProfilePage() {
  const router = useRouter()
  const { data: session, isPending } = useSession()
  const user = session?.user

  // Proxy already gates this route on the cookie; this covers the
  // brief moment before the session state resolves on the client.
  useEffect(() => {
    if (!isPending && !user) {
      router.replace("/login?next=/my-profile")
    }
  }, [isPending, user, router])

  if (isPending || !user) {
    return (
      <main className="mx-auto flex w-full max-w-md flex-1 items-center justify-center px-4 py-12">
        <p className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
          <LoaderCircle className="size-4 animate-spin" aria-hidden="true" />
          Loading your profile…
        </p>
      </main>
    )
  }

  const memberSince = user.createdAt
    ? new Date(user.createdAt).toLocaleDateString("en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : null

  return (
    <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-4 py-12">
      <Card>
        <CardHeader className="w-full items-center text-center">
          <Avatar size="lg">
            {user.image ? <AvatarImage src={user.image} alt={user.name} /> : null}
            <AvatarFallback delay={0}>{getInitials(user.name)}</AvatarFallback>
          </Avatar>
          <CardTitle className="mt-2 text-xl">{user.name}</CardTitle>
          <CardDescription className="flex items-center gap-1.5">
            <Mail className="size-3.5" aria-hidden="true" />
            {user.email}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-4">
          <div className="flex items-center justify-between text-sm">
            <span className="flex items-center gap-2 text-muted-foreground">
              <User className="size-4" aria-hidden="true" /> Member since
            </span>
            <span className="font-medium">{memberSince ?? "—"}</span>
          </div>
          <Separator />
          <div className="flex flex-col gap-2">
            <Link
              href="/my-books"
              className={cn(buttonVariants({ variant: "outline" }), "w-full justify-start")}
            >
              <Library aria-hidden="true" /> My Books
            </Link>
            <Link
              href="/my-borrows"
              className={cn(buttonVariants({ variant: "outline" }), "w-full justify-start")}
            >
              <History aria-hidden="true" /> My Borrows
            </Link>
          </div>
        </CardContent>
      </Card>
    </main>
  )
}
