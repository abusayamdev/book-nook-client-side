import type { Metadata } from "next"

import { HeroSlider } from "@/components/home/hero-slider"
import { HowBorrowingWorks } from "@/components/home/how-borrowing-works"
import { NewArrivals } from "@/components/home/new-arrivals"
import { TopCategories } from "@/components/home/top-categories"

export const metadata: Metadata = {
  title: "BookNook | Home",
  description:
    "BookNook — a small online library. Browse books, borrow available copies and share books from your own shelf.",
}

/**
 * / — Home page.
 *
 * Sections, top to bottom:
 *  1. HeroSlider      — Swiper banner with the three hero photos
 *  2. NewArrivals     — latest 6 books from the API (client-side fetch)
 *  3. HowBorrowingWorks — static 3-step explainer
 *  4. TopCategories   — static links into /books?category=…
 */
export default function HomePage() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-16 px-4 py-8 sm:gap-20 sm:px-6 sm:py-10">
      {/* The banner headings are h2, so the page keeps a single sr-only h1 */}
      <h1 className="sr-only">BookNook — A Small Online Library</h1>

      <HeroSlider />
      <NewArrivals />
      <HowBorrowingWorks />
      <TopCategories />
    </main>
  )
}
