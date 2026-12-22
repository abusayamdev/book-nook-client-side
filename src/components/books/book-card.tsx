"use client"

import * as React from "react"
import Link from "next/link"
import { BookOpen } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import type { Book } from "@/lib/api"
import { cn } from "@/lib/utils"

/**
 * One book in a catalogue grid (New Arrivals, All Books, …).
 *
 * Shows the cover (or a styled placeholder when there is no image),
 * category badge, title, author, live availability and a
 * "View Details" button that opens /books/[id].
 *
 * If a cover URL is dead (the image fails to load) we fall back to the
 * same placeholder instead of the browser's broken-image icon.
 */
function BookCard({ book }: { book: Book }) {
  const [imageFailed, setImageFailed] = React.useState(false)
  const showImage = Boolean(book.image) && !imageFailed

  return (
    <Card className="group/card h-full gap-0 pt-0 transition-shadow hover:shadow-md">
      {/* Cover image (3:4) */}
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-muted">
        {showImage && book.image ? (
          // eslint-disable-next-line @next/next/no-img-element -- covers come from arbitrary hosts (imgbb / legacy URLs)
          <img
            src={book.image}
            alt={`${book.title} cover`}
            loading="lazy"
            onError={() => setImageFailed(true)}
            className="size-full object-cover transition-transform duration-300 group-hover/card:scale-[1.03]"
          />
        ) : (
          <div className="flex size-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-muted to-secondary text-muted-foreground">
            <BookOpen className="size-10" aria-hidden="true" />
            <span className="line-clamp-2 px-4 text-center text-xs font-medium">
              {book.title}
            </span>
          </div>
        )}

        <Badge
          variant="secondary"
          className="absolute top-2 left-2 shadow-sm ring-1 ring-foreground/10"
        >
          {book.category}
        </Badge>
      </div>

      {/* Title + author */}
      <CardHeader className="gap-1 pt-4">
        <CardTitle className="line-clamp-2 text-base leading-snug" title={book.title}>
          {book.title}
        </CardTitle>
        <CardDescription className="line-clamp-1">
          by {book.author}
        </CardDescription>
      </CardHeader>

      {/* Availability */}
      <CardContent className="flex flex-1 flex-col justify-end pt-3 pb-4">
        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          <span
            className={cn(
              "size-2 shrink-0 rounded-full",
              book.isAvailable ? "bg-emerald-500" : "bg-destructive"
            )}
            aria-hidden="true"
          />
          {book.isAvailable
            ? `Available · ${book.availableCopies} of ${book.totalCopies} ${
                book.totalCopies === 1 ? "copy" : "copies"
              }`
            : "All copies borrowed"}
        </p>
      </CardContent>

      {/* CTA */}
      <CardFooter>
        <Link
          href={`/books/${book.id}`}
          className={cn(buttonVariants({ size: "sm" }), "w-full")}
        >
          View Details
        </Link>
      </CardFooter>
    </Card>
  )
}

export { BookCard }
