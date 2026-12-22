import type { Metadata } from "next"
import Link from "next/link"
import { BookOpen, Home, Library, SearchX } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export const metadata: Metadata = {
  title: "BookNook | Page Not Found",
  description:
    "The page you were looking for doesn't exist — head back to BookNook's shelves to keep browsing.",
}

/**
 * Custom 404 page for unmatched routes (and anything that calls notFound()).
 *
 * It renders inside the root layout, so the Navbar, Footer and theme toggle
 * stay available. The page explains what happened and offers two clear ways
 * forward: back to the Home page or into the All Books catalogue.
 */
export default function NotFound() {
  return (
    <main className="relative mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center px-4 py-16 text-center sm:px-6 sm:py-24">
      {/* Soft decorative glow behind the illustration */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 flex items-center justify-center overflow-hidden"
      >
        <div className="size-72 rounded-full bg-primary/5 blur-3xl sm:size-96" />
      </div>

      {/* 404 illustration: a book next to the big number */}
      <div
        className="mb-8 flex items-end justify-center gap-3 sm:gap-4"
        aria-hidden="true"
      >
        <span className="flex size-16 -rotate-6 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg shadow-primary/20 sm:size-20">
          <BookOpen className="size-8 sm:size-10" />
        </span>
        <span className="font-heading text-6xl font-bold tracking-tight sm:text-7xl">
          404
        </span>
      </div>

      <Badge variant="secondary" className="mb-4 gap-1.5 px-3 py-1">
        <SearchX aria-hidden="true" /> Page not found
      </Badge>

      <h1 className="max-w-xl text-3xl font-bold tracking-tight text-balance sm:text-4xl">
        This page is off the shelf
      </h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground text-balance sm:text-base">
        The page you&apos;re looking for doesn&apos;t exist, has moved, or the
        link may be mistyped. Let&apos;s get you back to something good to read.
      </p>

      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Link
          href="/"
          className={cn(buttonVariants({ size: "lg" }), "h-10 px-5")}
        >
          <Home aria-hidden="true" /> Back to Home
        </Link>
        <Link
          href="/books"
          className={cn(
            buttonVariants({ variant: "outline", size: "lg" }),
            "h-10 px-5"
          )}
        >
          <Library aria-hidden="true" /> Browse Books
        </Link>
      </div>

      <p className="mt-8 text-xs text-muted-foreground">
        Looking for your own books or borrows?{" "}
        <Link
          href="/my-books"
          className="font-medium text-foreground underline underline-offset-4 outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-ring/60"
        >
          My Books
        </Link>
        {" · "}
        <Link
          href="/my-borrows"
          className="font-medium text-foreground underline underline-offset-4 outline-none hover:text-primary focus-visible:ring-2 focus-visible:ring-ring/60"
        >
          My Borrows
        </Link>
      </p>
    </main>
  )
}
