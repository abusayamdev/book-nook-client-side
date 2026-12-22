import Link from "next/link"
import {
  ArrowUpRight,
  BookOpen,
  FlaskConical,
  Landmark,
  Shapes,
  Smile,
} from "lucide-react"

import { Card, CardContent } from "@/components/ui/card"

/**
 * The five categories offered by the Add Book form (api/schemas/book.schema.ts).
 * Each card links to the catalogue pre-filtered by that category.
 */
const categories = [
  { name: "Fiction", icon: BookOpen, blurb: "Novels and stories" },
  { name: "Science", icon: FlaskConical, blurb: "Discovery and ideas" },
  { name: "History", icon: Landmark, blurb: "The past, retold" },
  { name: "Kids", icon: Smile, blurb: "For young readers" },
  { name: "Others", icon: Shapes, blurb: "Everything else" },
]

/**
 * Home page static section: quick links into the catalogue by category.
 * Purely informational — no data fetching.
 */
function TopCategories() {
  return (
    <section
      aria-labelledby="top-categories-heading"
      className="flex flex-col gap-6"
    >
      <div className="flex flex-col gap-1.5">
        <span className="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
          Explore the shelves
        </span>
        <h2
          id="top-categories-heading"
          className="text-2xl font-bold tracking-tight sm:text-3xl"
        >
          Top Categories
        </h2>
        <p className="text-sm text-muted-foreground">
          Jump straight into the kind of book you are in the mood for.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {categories.map(({ name, icon: Icon, blurb }) => (
          <Link
            key={name}
            href={`/books?category=${encodeURIComponent(name)}`}
            className="group/cat rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring/60"
          >
            <Card className="h-full gap-3 pt-5 transition-colors group-hover/cat:bg-muted/60 group-hover/cat:ring-foreground/25">
              <CardContent className="flex flex-col gap-3">
                <span className="flex size-10 items-center justify-center rounded-xl bg-secondary text-secondary-foreground">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <div className="flex flex-col gap-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium">{name}</span>
                    <ArrowUpRight
                      className="size-4 text-muted-foreground transition-transform group-hover/cat:translate-x-0.5 group-hover/cat:-translate-y-0.5"
                      aria-hidden="true"
                    />
                  </div>
                  <span className="text-xs text-muted-foreground">{blurb}</span>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </section>
  )
}

export { TopCategories }
