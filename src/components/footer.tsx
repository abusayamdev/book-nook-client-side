import Link from "next/link"
import { BookOpen, Clock, Mail, Rss } from "lucide-react"

import { buttonVariants } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { FooterYear } from "@/components/footer-year"
import { NewsletterForm } from "@/components/newsletter-form"
import { cn } from "@/lib/utils"

const exploreLinks = [
  { label: "Home", href: "/" },
  { label: "Browse Books", href: "/books" },
  { label: "Add a Book", href: "/add-book" },
]

const accountLinks = [
  { label: "Login", href: "/login" },
  { label: "Register", href: "/register" },
  { label: "My Books", href: "/my-books" },
  { label: "My Borrows", href: "/my-borrows" },
]

function XIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true" focusable="false">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  )
}

function FooterLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className="text-sm text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring/60 rounded-sm"
    >
      {children}
    </Link>
  )
}

function Footer() {
  return (
    <footer className="mt-auto w-full border-t bg-background">
      <div className="mx-auto max-w-6xl px-4 pt-12 sm:px-6">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div className="flex flex-col gap-4">
            <Link href="/" className="flex items-center gap-2.5 self-start rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring/60" aria-label="BookNook — home">
              <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
                <BookOpen className="size-5" aria-hidden="true" />
              </span>
              <span className="text-base font-bold tracking-tight">
                Book<span className="text-muted-foreground">Nook</span>
              </span>
            </Link>
            <p className="max-w-xs text-sm leading-relaxed text-muted-foreground">
              A small online library where members discover books, contribute
              their own, and borrow copies from each other.
            </p>
            <div className="flex flex-col gap-2 text-sm text-muted-foreground">
              <a
                href="mailto:hello@booknook.app"
                className="flex items-center gap-2 transition-colors hover:text-foreground"
              >
                <Mail className="size-4 shrink-0" aria-hidden="true" />
                hello@booknook.app
              </a>
              <span className="flex items-center gap-2">
                <Clock className="size-4 shrink-0" aria-hidden="true" />
                Support: Sat–Thu, 9am–8pm
              </span>
            </div>
            <div className="flex items-center gap-1">
              {/* Plain anchors styled like icon buttons (semantic links). */}
              <a
                href="#"
                aria-label="BookNook on X"
                className={cn(
                  buttonVariants({ variant: "ghost", size: "icon" }),
                  "rounded-full text-muted-foreground hover:text-foreground"
                )}
              >
                <XIcon className="size-4" />
              </a>
              <a
                href="mailto:hello@booknook.app"
                aria-label="Email BookNook"
                className={cn(
                  buttonVariants({ variant: "ghost", size: "icon" }),
                  "rounded-full text-muted-foreground hover:text-foreground"
                )}
              >
                <Mail aria-hidden="true" />
              </a>
              <a
                href="#"
                aria-label="BookNook updates feed"
                className={cn(
                  buttonVariants({ variant: "ghost", size: "icon" }),
                  "rounded-full text-muted-foreground hover:text-foreground"
                )}
              >
                <Rss aria-hidden="true" />
              </a>
            </div>
          </div>

          {/* Explore */}
          <nav aria-label="Explore" className="flex flex-col gap-3">
            <h3 className="text-sm font-semibold">Explore</h3>
            {exploreLinks.map((link) => (
              <FooterLink key={link.href} href={link.href}>
                {link.label}
              </FooterLink>
            ))}
          </nav>

          {/* Account */}
          <nav aria-label="Account" className="flex flex-col gap-3">
            <h3 className="text-sm font-semibold">Account</h3>
            {accountLinks.map((link) => (
              <FooterLink key={link.href} href={link.href}>
                {link.label}
              </FooterLink>
            ))}
          </nav>

          {/* Newsletter */}
          <div className="flex flex-col gap-3">
            <h3 className="text-sm font-semibold">Stay in the loop</h3>
            <p className="text-sm leading-relaxed text-muted-foreground">
              New books and borrowing updates, occasionally. No spam.
            </p>
            <NewsletterForm />
          </div>
        </div>

        <Separator className="my-8" />

        {/* Bottom bar */}
        <div className="flex flex-col items-center justify-between gap-3 pb-8 text-xs text-muted-foreground sm:flex-row">
          <FooterYear />
          <div className="flex items-center gap-5">
            <Link href="/books" className="transition-colors hover:text-foreground">
              Browse books
            </Link>
            <Link href="/register" className="transition-colors hover:text-foreground">
              Join the library
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}

export { Footer }
