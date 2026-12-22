"use client"

import * as React from "react"
import Image from "next/image"
import Link from "next/link"
import { ArrowRight, Sparkles } from "lucide-react"
import { Autoplay, Navigation, Pagination } from "swiper/modules"
import { Swiper, SwiperSlide } from "swiper/react"

// Swiper core styles + the modules used below (navigation arrows, pagination dots)
import "swiper/css"
import "swiper/css/navigation"
import "swiper/css/pagination"

import { Badge } from "@/components/ui/badge"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

/** "light" = dark text on a cream overlay; "dark" = white text on a dark overlay */
type SlideTone = "light" | "dark"

/** One slide of the home page banner. */
type HeroSlide = {
  /** small pill text above the title */
  eyebrow: string
  title: string
  description: string
  /** Background photo from /public/images/hero */
  image: string
  imageAlt: string
  tone: SlideTone
  /** object-position for the photo (keeps the subject visible on small screens) */
  imageClass: string
}

const slides: HeroSlide[] = [
  {
    eyebrow: "Welcome to BookNook",
    title: "Find your next great read",
    description:
      "Browse a growing shelf of stories, ideas and guides — all shared by readers in your community.",
    image: "/images/hero/hero_1.png",
    imageAlt:
      "A reader enjoying an open book at a sunlit library table with shelves behind",
    tone: "light",
    imageClass: "object-[72%_50%] sm:object-center",
  },
  {
    eyebrow: "Share your shelf",
    title: "Lend a book, keep stories moving",
    description:
      "Add a book in a minute — upload a cover, set how many copies you have, and let others borrow them.",
    image: "/images/hero/hero_2.png",
    imageAlt:
      "A cosy reading corner with an armchair, stacked books and a warm lamp against a green wall",
    tone: "dark",
    imageClass: "object-center",
  },
  {
    eyebrow: "Simple borrowing",
    title: "Borrow in a click, return with ease",
    description:
      "Pick any available copy, keep it for up to 14 days, and return it from My Borrows when you are done.",
    image: "/images/hero/hero_3.png",
    imageAlt:
      "An open book and a cup of coffee on a wooden table in warm morning light",
    tone: "light",
    imageClass: "object-[58%_50%] sm:object-center",
  },
]

/**
 * Per-tone colours:
 *  - overlayMobile  : vertical gradient (text sits at the bottom on phones)
 *  - overlayDesktop : horizontal gradient from the left (text sits on the left)
 *  - badge / title / text / cta : colours that stay readable above that overlay
 */
const tones: Record<
  SlideTone,
  {
    overlayMobile: string
    overlayDesktop: string
    badge: string
    title: string
    text: string
    cta: string
  }
> = {
  light: {
    overlayMobile:
      "bg-gradient-to-t from-[#F5EAD7] via-[#F5EAD7]/85 to-[#F5EAD7]/15",
    overlayDesktop:
      "bg-gradient-to-r from-[#F5EAD7] via-[#F5EAD7]/80 to-transparent",
    badge: "border-black/10 bg-black/5 text-neutral-800",
    title: "text-neutral-900",
    text: "text-neutral-700",
    cta: "bg-neutral-900 text-white hover:bg-neutral-800",
  },
  dark: {
    overlayMobile: "bg-gradient-to-t from-black/80 via-black/45 to-black/10",
    overlayDesktop: "bg-gradient-to-r from-black/65 via-black/35 to-black/5",
    badge: "border-white/25 bg-white/15 text-white",
    title: "text-white",
    text: "text-white/85",
    cta: "bg-white text-neutral-900 hover:bg-white/90",
  },
}

/** Visual content of one slide (shared by the static first slide and the Swiper slides). */
function SlideContent({
  slide,
  priority = false,
}: {
  slide: HeroSlide
  priority?: boolean
}) {
  const tone = tones[slide.tone]

  return (
    <div className="relative isolate min-h-[440px] w-full overflow-hidden">
      {/* Background photo (served optimised by next/image) */}
      <Image
        src={slide.image}
        alt={slide.imageAlt}
        fill
        priority={priority}
        sizes="(min-width: 1152px) 1152px, 100vw"
        className={cn("object-cover", slide.imageClass)}
      />

      {/* Tone overlays so the text stays readable: vertical on phones, horizontal on sm+ */}
      <div
        className={cn("absolute inset-0 sm:hidden", tone.overlayMobile)}
        aria-hidden="true"
      />
      <div
        className={cn(
          "absolute inset-0 hidden sm:block",
          tone.overlayDesktop
        )}
        aria-hidden="true"
      />

      {/* Slide content */}
      <div className="relative z-10 flex min-h-[440px] flex-col justify-end gap-3 px-6 pt-20 pb-16 sm:justify-center sm:gap-4 sm:px-10 sm:pt-14 md:px-14 lg:px-16">
        <Badge
          variant="outline"
          className={cn(
            "h-auto w-fit rounded-full px-3 py-1 text-xs font-medium backdrop-blur-sm",
            tone.badge
          )}
        >
          <Sparkles aria-hidden="true" />
          {slide.eyebrow}
        </Badge>

        <h2
          className={cn(
            "max-w-xl text-3xl font-bold tracking-tight sm:text-4xl lg:text-5xl",
            tone.title
          )}
        >
          {slide.title}
        </h2>

        <p
          className={cn(
            "max-w-xl text-sm leading-relaxed sm:text-base",
            tone.text
          )}
        >
          {slide.description}
        </p>

        <div className="mt-2 sm:mt-3">
          {/* A Link styled with buttonVariants (keeps it a real <a> element) */}
          <Link
            href="/books"
            className={cn(
              buttonVariants({ size: "lg" }),
              "h-10 rounded-full px-6 font-semibold",
              tone.cta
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
 * Each slide shows one of the photos in /public/images/hero as its
 * background, with a title, a short text and a "Browse Books" button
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

  // Tone of the slide currently on screen — the pagination dots over the
  // banner switch between dark (light slides) and white (dark slides).
  const [activeTone, setActiveTone] = React.useState<SlideTone>(
    slides[0].tone
  )

  // Prerender + first paint: static first slide (no Swiper yet).
  if (!mounted) {
    return (
      <section aria-roledescription="carousel" aria-label="BookNook highlights">
        <div className="overflow-hidden rounded-2xl border shadow-sm">
          <SlideContent slide={slides[0]} priority />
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
        onSlideChange={(swiper) => {
          // realIndex = the actual slide (works while looping)
          const slide = slides[swiper.realIndex]
          if (slide) setActiveTone(slide.tone)
        }}
        className={cn(
          "hero-swiper overflow-hidden rounded-2xl border shadow-sm",
          activeTone === "light" ? "hero-swiper-light" : "hero-swiper-dark"
        )}
      >
        {slides.map((slide, index) => (
          <SwiperSlide key={slide.title}>
            <SlideContent slide={slide} priority={index === 0} />
          </SwiperSlide>
        ))}
      </Swiper>
    </section>
  )
}

export { HeroSlider }
