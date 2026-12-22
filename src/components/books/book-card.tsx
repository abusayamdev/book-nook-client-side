"use client"

import * as React from "react"
import Link from "next/link"
import { ArrowRight, BookOpen, User } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import type { Book } from "@/lib/api"
import { cn } from "@/lib/utils"

/**
 * One book in a catalogue grid (New Arrivals, All Books, …).
 *
 * Landscape card (like the reference): cover on the left, details on the
 * right — category badge, title, author, short description, availability
 * pill and the "View Details" button. Three cards fit per row on desktop.
 *
 * The cover box takes the card's full height, and `object-contain` keeps the
 * whole cover visible whatever the image's aspect ratio is. If a cover URL
 * is dead (or missing) we show the styled placeholder instead of a broken
 * image icon.
 */
function BookCard({ book }: { book: Book }) {
  const [imageFailed, setImageFailed] = React.useState(false)
  const showImage = Boolean(book.image) && !imageFailed
  const description = book.description?.trim()

  return (
    <Card className="group/card h-full p-4 transition-shadow hover:shadow-md">
      <div className="flex flex-1 gap-4">
        {/* Cover — full image visible, never cropped */}
        <div className="relative w-28 shrink-0 self-stretch overflow-hidden rounded-xl border bg-muted sm:w-36 lg:w-32 xl:w-36">
          {showImage && book.image ? (
            // eslint-disable-next-line @next/next/no-img-element -- covers come from arbitrary hosts (imgbb / legacy URLs)
            <img
              src={book.image}
              alt={`${book.title} cover`}
              loading="lazy"
              onError={() => setImageFailed(true)}
              className="absolute inset-0 size-full object-contain"
            />
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-gradient-to-br from-muted to-secondary p-2 text-center text-muted-foreground">
              <BookOpen className="size-7" aria-hidden="true" />
              <span className="line-clamp-2 text-[11px] font-medium">
                {book.title}
              </span>
            </div>
          )}
        </div>

        {/* Details */}
        <div className="flex min-w-0 flex-1 flex-col">
          <Badge variant="secondary" className="w-fit">
            {book.category}
          </Badge>

          <h3
            className="mt-2 line-clamp-2 text-base leading-snug font-semibold"
            title={book.title}
          >
            {book.title}
          </h3>

          <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
            <User className="size-3.5 shrink-0" aria-hidden="true" />
            <span className="line-clamp-1">{book.author}</span>
          </p>

          {description ? (
            <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-muted-foreground">
              {description}
            </p>
          ) : null}

          <div className="mt-auto flex flex-col gap-2 pt-3">
            <p
              className={cn(
                "flex w-fit items-center gap-1.5 rounded-full px-2 py-1 text-[11px] leading-none font-medium",
                book.isAvailable
                  ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
                  : "bg-destructive/10 text-destructive"
              )}
            >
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

            <Link
              href={`/books/${book.id}`}
              className={cn(
                buttonVariants({ size: "sm" }),
                "h-8 w-full gap-1.5"
              )}
            >
              View Details <ArrowRight aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </Card>
  )
}

export { BookCard }
