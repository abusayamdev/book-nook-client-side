import type { Metadata } from "next"

import { HeroSlider } from "@/components/home/hero-slider"

export const metadata: Metadata = {
  title: "BookNook | Home",
  description:
    "BookNook — a small online library. Browse books, borrow available copies and share books from your own shelf.",
}

/**
 * / — Home page.
 *
 * Currently renders the hero banner (Swiper slider).
 * Next sections (New Arrivals, How Borrowing Works, Top Categories)
 * will be added below the banner.
 */
export default function HomePage() {
  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-14 px-4 py-8 sm:px-6 sm:py-10">
      {/* The banner headings are h2, so the page keeps a single sr-only h1 */}
      <h1 className="sr-only">BookNook — A Small Online Library</h1>

      <HeroSlider />
    </main>
  )
}
