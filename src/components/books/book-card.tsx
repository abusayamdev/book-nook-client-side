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
          <div className="flex size-full flex-col items-center justify-center gap-1.5 bg-gradient-to-br from-muted to-secondary text-muted-foreground">
            <BookOpen className="size-8" aria-hidden="true" />
            <span className="line-clamp-2 px-3 text-center text-[11px] font-medium">
              {book.title}
            </span>
          </div>
        )}

        <Badge
          variant="secondary"
          className="absolute top-1.5 left-1.5 h-5 px-2 text-[11px] shadow-sm ring-1 ring-foreground/10"
        >
          {book.category}
        </Badge>
      </div>

      {/* Title + author */}
      <CardHeader className="gap-0.5 px-3 pt-3">
        <CardTitle
          className="line-clamp-2 text-sm leading-snug font-semibold"
          title={book.title}
        >
          {book.title}
        </CardTitle>
        <CardDescription className="line-clamp-1 text-xs">
          by {book.author}
        </CardDescription>
      </CardHeader>

      {/* Availability */}
      <CardContent className="flex flex-1 flex-col justify-end px-3 pt-2 pb-3">
        <p className="flex items-center gap-1.5 text-[11px] leading-snug text-muted-foreground sm:text-xs">
          <span
            className={cn(
              "size-1.5 shrink-0 rounded-full",
              book.isAvailable ? "bg-emerald-500" : "bg-destructive"
            )}
            aria-hidden="true"
          />
          {book.isAvailable
            ? `${book.availableCopies} of ${book.totalCopies} available`
            : "All copies borrowed"}
        </p>
      </CardContent>

      {/* CTA */}
      <CardFooter className="px-3 py-2.5">
        <Link
          href={`/books/${book.id}`}
          className={cn(buttonVariants({ size: "sm" }), "h-7 w-full text-xs")}
        >
          View Details
        </Link>
      </CardFooter>
    </Card>
  )
}

export { BookCard }
