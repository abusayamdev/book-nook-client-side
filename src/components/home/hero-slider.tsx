"use client"

import * as React from "react"
import type { ComponentType } from "react"
import Link from "next/link"
import { ArrowRight, BookOpen, HandHeart, Library, Sparkles } from "lucide-react"
import { Autoplay, Navigation, Pagination } from "swiper/modules"
import { Swiper, SwiperSlide } from "swiper/react"

// Swiper core styles + the modules used below (navigation arrows, pagination dots)
import "swiper/css"
import "swiper/css/navigation"
import "swiper/css/pagination"

import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

/** One slide of the home page banner. */
type HeroSlide = {
  /** small pill text above the title */
  eyebrow: string
  title: string
  description: string
  /** Tailwind gradient classes for the slide background */
  gradient: string
  /** Decorative icon shown on the right side (large screens) */
  icon: ComponentType<{ className?: string }>
}

const slides: HeroSlide[] = [
  {
    eyebrow: "Welcome to BookNook",
    title: "Find your next great read",
    description:
      "Browse a growing shelf of stories, ideas and guides — all shared by readers in your community.",
    gradient: "from-emerald-800 via-teal-800 to-cyan-900",
    icon: BookOpen,
  },
  {
    eyebrow: "Share your shelf",
    title: "Lend a book, keep stories moving",
    description:
      "Add a book in a minute — upload a cover, set how many copies you have, and let others borrow them.",
    gradient: "from-indigo-800 via-violet-800 to-fuchsia-900",
    icon: Library,
  },
  {
    eyebrow: "Simple borrowing",
    title: "Borrow in a click, return with ease",
    description:
      "Pick any available copy, keep it for up to 14 days, and return it from My Borrows when you are done.",
    gradient: "from-amber-800 via-orange-800 to-rose-900",
    icon: HandHeart,
  },
]

/** Visual content of one slide (shared by the static first slide and the Swiper slides). */
function SlideContent({ slide }: { slide: HeroSlide }) {
  const Icon = slide.icon

  return (
    <div
      className={cn(
        "relative isolate overflow-hidden bg-gradient-to-br",
        slide.gradient
      )}
    >
      {/* Decorative background shapes (ignored by screen readers) */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className="absolute -top-24 -right-16 size-80 rounded-full bg-white/10 blur-2xl" />
        <div className="absolute -bottom-28 -left-10 size-72 rounded-full bg-black/20 blur-2xl" />
        <Icon className="absolute right-10 bottom-14 hidden size-52 text-white/10 lg:block" />
      </div>

      {/* Slide content */}
      <div className="relative flex min-h-[380px] flex-col justify-center gap-4 px-6 py-14 pb-16 text-white sm:min-h-[430px] sm:px-10 md:px-14 lg:px-16">
        <span className="inline-flex w-fit items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium tracking-wide text-white">
          <Sparkles className="size-3.5" aria-hidden="true" />
          {slide.eyebrow}
        </span>

        <h2 className="max-w-xl text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl">
          {slide.title}
        </h2>

        <p className="max-w-xl text-sm leading-relaxed text-white/85 sm:text-base">
          {slide.description}
        </p>

        <div className="mt-3">
          {/* A Link styled as a button (keeps it a real <a> element) */}
          <Link
            href="/books"
            className={cn(
              buttonVariants({ size: "lg" }),
              "h-10 rounded-full bg-white px-6 font-semibold text-neutral-900 hover:bg-white/90"
            )}
          >
            Browse Books
            <ArrowRight aria-hidden="true" />
          </Link>
        </div>
      </div>
    </div>
  )
}

// useSyncExternalStore trick: returns false during prerender and true after
// hydration. It lets us avoid rendering Swiper on the server (see HeroSlider).
const emptySubscribe = () => () => {}

/**
 * Home page hero banner — a Swiper.js slider with three slides.
 *
 * Each slide has a title, a short text and a "Browse Books" button
 * that links to /books.
 *
 * Why the `mounted` check: Swiper's Autoplay module calls `new Date()`
 * while initialising. Next.js 16 (Cache Components) does not allow that
 * during prerender, so before hydration we render the first slide as a
 * plain static block and mount the real Swiper right after hydration.
 */
function HeroSlider() {
  const mounted = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  )

  // Prerender + first paint: static first slide (no Swiper yet).
  if (!mounted) {
    return (
      <section aria-roledescription="carousel" aria-label="BookNook highlights">
        <div className="overflow-hidden rounded-2xl border shadow-sm">
          <SlideContent slide={slides[0]} />
        </div>
      </section>
    )
  }

  return (
    <section aria-roledescription="carousel" aria-label="BookNook highlights">
      <Swiper
        modules={[Autoplay, Navigation, Pagination]}
        loop
        speed={600}
        autoplay={{ delay: 5500, disableOnInteraction: false }}
        pagination={{ clickable: true }}
        navigation
        className="hero-swiper overflow-hidden rounded-2xl border shadow-sm"
      >
        {slides.map((slide) => (
          <SwiperSlide key={slide.title}>
            <SlideContent slide={slide} />
          </SwiperSlide>
        ))}
      </Swiper>
    </section>
  )
}

export { HeroSlider }
