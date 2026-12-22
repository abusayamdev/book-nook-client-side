import Link from "next/link"
import { BookOpen, Globe, Mail, Rss } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { FooterYear } from "@/components/footer-year"
import { NewsletterForm } from "@/components/newsletter-form"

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

const socialLinks = [
  { label: "BookNook on the web", href: "#", icon: Globe },
  { label: "Email BookNook", href: "#", icon: Mail },
  { label: "BookNook updates feed", href: "#", icon: Rss },
]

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
            <div className="flex items-center gap-1">
              {socialLinks.map(({ label, href, icon: Icon }) => (
                <Button
                  key={label}
                  variant="ghost"
                  size="icon"
                  className="rounded-full text-muted-foreground hover:text-foreground"
                  render={<a href={href} aria-label={label} />}
                >
                  <Icon aria-hidden="true" />
                </Button>
              ))}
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
