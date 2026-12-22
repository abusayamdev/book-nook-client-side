import { BookOpen, Search, Undo2 } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

const steps = [
  {
    step: "01",
    icon: Search,
    title: "Find a book",
    text: "Browse the catalogue and check how many copies are available before you borrow.",
  },
  {
    step: "02",
    icon: BookOpen,
    title: "Borrow a copy",
    text: "Sign in, borrow an available copy for up to 14 days — it is saved in My Borrows.",
  },
  {
    step: "03",
    icon: Undo2,
    title: "Return it",
    text: "Return the book from My Borrows when you are done. The copy opens up for the next reader.",
  },
]

/**
 * Home page static section: three steps that explain the borrowing flow.
 * Purely informational — no data fetching.
 */
function HowBorrowingWorks() {
  return (
    <section
      aria-labelledby="how-borrowing-works-heading"
      className="flex flex-col gap-6"
    >
      <div className="flex flex-col gap-1.5">
        <span className="text-xs font-semibold tracking-widest text-muted-foreground uppercase">
          Simple and fair
        </span>
        <h2
          id="how-borrowing-works-heading"
          className="text-2xl font-bold tracking-tight sm:text-3xl"
        >
          How Borrowing Works
        </h2>
        <p className="text-sm text-muted-foreground">
          Three easy steps between you and your next book.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        {steps.map(({ step, icon: Icon, title, text }) => (
          <Card key={step} className="h-full gap-3 pt-6">
            <CardHeader className="gap-3">
              <div className="flex items-center justify-between">
                <span className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <Badge variant="outline" className="font-mono text-xs">
                  {step}
                </Badge>
              </div>
              <CardTitle className="text-lg">{title}</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription className="leading-relaxed">
                {text}
              </CardDescription>
            </CardContent>
          </Card>
        ))}
      </div>
    </section>
  )
}

export { HowBorrowingWorks }
