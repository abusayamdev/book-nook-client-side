"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useTheme } from "next-themes"
import {
  BookOpen,
  ChevronDown,
  LogOut,
  Menu,
  Monitor,
  Moon,
  Sun,
  User,
} from "lucide-react"

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Button, buttonVariants } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
} from "@/components/ui/navigation-menu"
import { Separator } from "@/components/ui/separator"
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import { signOut, useSession } from "@/lib/auth-client"
import { cn } from "@/lib/utils"

type NavLink = {
  label: string
  href: string
}

const publicLinks: NavLink[] = [
  { label: "Home", href: "/" },
  { label: "All Books", href: "/books" },
]

const userLinks: NavLink[] = [
  { label: "Add Book", href: "/add-book" },
  { label: "My Books", href: "/my-books" },
  { label: "My Borrows", href: "/my-borrows" },
]

function isActive(pathname: string, href: string) {
  if (href === "/") return pathname === "/"
  return pathname === href || pathname.startsWith(`${href}/`)
}

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("")
}

/**
 * Optional overrides for tests/storybook. In the real app nothing is passed:
 * the signed-in user comes from `useSession()` below.
 */
type NavbarProps = {
  userName?: string | null
  userEmail?: string | null
  userImage?: string | null
  onSignOut?: () => void
}

function Navbar({
  userName: userNameProp = null,
  userEmail: userEmailProp = null,
  userImage: userImageProp = null,
  onSignOut,
}: NavbarProps) {
  const pathname = usePathname() ?? "/"
  const router = useRouter()

  // Live auth state: `session` is null for guests and holds the user
  // (name, email, image) when signed in. `useSession` re-renders the navbar
  // automatically after login / logout.
  const { data: session } = useSession()
  const currentUser = session?.user
  const userName = userNameProp ?? currentUser?.name ?? null
  const userEmail = userEmailProp ?? currentUser?.email ?? null
  const userImage = userImageProp ?? currentUser?.image ?? null
  const { resolvedTheme, theme, setTheme } = useTheme()
  const [mobileOpen, setMobileOpen] = React.useState(false)
  const mounted = React.useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  )

  // Logout: ask Better Auth to clear the session cookie, close the mobile
  // menu, then go to the home page. (signOut() already updates the session
  // store, so the navbar switches to the guest state by itself. Do NOT call
  // router.refresh() here — it would refresh the current private route
  // before navigation finishes and the proxy would send us to /login.)
  const handleSignOut =
    onSignOut ??
    (async () => {
      await signOut()
      setMobileOpen(false)
      router.push("/")
    })

  const links = userName ? [...publicLinks, ...userLinks] : publicLinks
  const isDark = mounted && resolvedTheme === "dark"

  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/80 backdrop-blur-md supports-[backdrop-filter]:bg-background/60">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        {/* Brand — a plain <Link> styled with buttonVariants so it stays a
            semantic navigation link (not role="button"). */}
        <Link
          href="/"
          aria-label="BookNook — home"
          className={cn(
            buttonVariants({ variant: "ghost" }),
            "h-auto shrink-0 gap-2.5 px-1.5 hover:bg-transparent"
          )}
        >
          <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
            <BookOpen className="size-5" aria-hidden="true" />
          </span>
          <span className="flex flex-col items-start leading-none">
            <span className="text-base font-bold tracking-tight">
              Book<span className="text-muted-foreground">Nook</span>
            </span>
            <span className="mt-1 hidden text-[11px] font-medium tracking-wide text-muted-foreground xl:block">
              A small online library
            </span>
          </span>
        </Link>

        {/* Desktop navigation (shadcn NavigationMenu) */}
        <NavigationMenu aria-label="Primary" className="hidden md:flex">
          <NavigationMenuList>
            {links.map((link) => {
              const active = isActive(pathname, link.href)
              return (
                <NavigationMenuItem key={link.href}>
                  <NavigationMenuLink
                    active={active}
                    render={<Link href={link.href} aria-current={active ? "page" : undefined} />}
                    className={cn(
                      "px-3.5",
                      active
                        ? "bg-accent font-medium text-accent-foreground"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {link.label}
                  </NavigationMenuLink>
                </NavigationMenuItem>
              )
            })}
          </NavigationMenuList>
        </NavigationMenu>

        {/* Right actions */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Theme selector (shadcn DropdownMenu + RadioGroup) */}
          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button variant="ghost" size="icon" className="rounded-full" aria-label="Toggle theme" />
              }
            >
              {mounted ? (
                isDark ? (
                  <Sun aria-hidden="true" />
                ) : (
                  <Moon aria-hidden="true" />
                )
              ) : (
                <span className="size-4" aria-hidden="true" />
              )}
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {/* Base UI: a menu label must sit inside a Group / RadioGroup. */}
              <DropdownMenuGroup>
                <DropdownMenuLabel>Theme</DropdownMenuLabel>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuRadioGroup
                value={theme ?? "system"}
                onValueChange={(value) => setTheme(value)}
              >
                <DropdownMenuRadioItem value="light">
                  <Sun aria-hidden="true" /> Light
                </DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="dark">
                  <Moon aria-hidden="true" /> Dark
                </DropdownMenuRadioItem>
                <DropdownMenuRadioItem value="system">
                  <Monitor aria-hidden="true" /> System
                </DropdownMenuRadioItem>
              </DropdownMenuRadioGroup>
            </DropdownMenuContent>
          </DropdownMenu>

          <Separator orientation="vertical" className="hidden h-6 sm:block" />

          {userName ? (
            /* Signed-in user menu (shadcn DropdownMenu + Avatar) */
            <DropdownMenu>
              <DropdownMenuTrigger
                render={<Button variant="ghost" size="sm" className="gap-2 px-2" aria-label="Account menu" />}
              >
                <Avatar size="sm">
                  {userImage ? <AvatarImage src={userImage} alt={userName} /> : null}
                  <AvatarFallback delay={0}>{getInitials(userName)}</AvatarFallback>
                </Avatar>
                <span className="hidden max-w-28 truncate sm:inline">{userName}</span>
                <ChevronDown className="size-4 text-muted-foreground" aria-hidden="true" />
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                {/* Base UI: GroupLabel must be inside a Group. */}
                <DropdownMenuGroup>
                  <DropdownMenuLabel className="font-normal">
                    <span className="flex flex-col">
                      <span className="font-medium">{userName}</span>
                      {userEmail ? (
                        <span className="truncate text-xs text-muted-foreground">{userEmail}</span>
                      ) : null}
                    </span>
                  </DropdownMenuLabel>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuItem render={<Link href="/my-profile" />}>
                  <User aria-hidden="true" /> My Profile
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleSignOut}>
                  <LogOut aria-hidden="true" /> Logout
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <div className="hidden items-center gap-1.5 sm:flex">
              <Link href="/login" className={buttonVariants({ variant: "ghost", size: "sm" })}>
                Login
              </Link>
              <Link href="/register" className={buttonVariants({ size: "sm" })}>
                Register
              </Link>
            </div>
          )}

          {/* Mobile menu (shadcn Sheet) */}
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger
              render={
                <Button
                  variant="ghost"
                  size="icon"
                  className="rounded-full md:hidden"
                  aria-label="Open menu"
                />
              }
            >
              <Menu aria-hidden="true" />
            </SheetTrigger>
            <SheetContent side="right" className="w-72">
              <SheetHeader>
                <SheetTitle>Menu</SheetTitle>
                <SheetDescription>BookNook navigation</SheetDescription>
              </SheetHeader>

              <nav aria-label="Mobile" className="flex flex-col gap-1 px-3">
                {links.map((link) => {
                  const active = isActive(pathname, link.href)
                  return (
                    <SheetClose
                      key={link.href}
                      render={
                        <Link
                          href={link.href}
                          aria-current={active ? "page" : undefined}
                        />
                      }
                      className={cn(
                        "flex items-center rounded-lg px-3 py-2.5 text-sm transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring/60",
                        active
                          ? "bg-accent font-medium text-accent-foreground"
                          : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                      )}
                    >
                      {link.label}
                    </SheetClose>
                  )
                })}
              </nav>

              <SheetFooter>
                {userName ? (
                  <>
                    <div className="flex items-center gap-2.5 px-1 pb-1">
                      <Avatar size="sm">
                        {userImage ? <AvatarImage src={userImage} alt={userName} /> : null}
                        <AvatarFallback delay={0}>{getInitials(userName)}</AvatarFallback>
                      </Avatar>
                      <span className="truncate text-sm font-medium">{userName}</span>
                    </div>
                    <Button variant="outline" className="w-full" onClick={handleSignOut}>
                      <LogOut aria-hidden="true" /> Logout
                    </Button>
                  </>
                ) : (
                  <div className="flex gap-2">
                    <Link
                      href="/login"
                      className={cn(buttonVariants({ variant: "outline" }), "flex-1")}
                    >
                      Login
                    </Link>
                    <Link href="/register" className={cn(buttonVariants(), "flex-1")}>
                      Register
                    </Link>
                  </div>
                )}
              </SheetFooter>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  )
}

export { Navbar }
