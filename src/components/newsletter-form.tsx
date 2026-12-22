"use client"

import * as React from "react"
import { Check } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

function NewsletterForm() {
  const [email, setEmail] = React.useState("")
  const [subscribed, setSubscribed] = React.useState(false)

  if (subscribed) {
    return (
      <p className="flex items-center gap-2 text-sm text-muted-foreground" role="status">
        <span className="flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground">
          <Check className="size-3" aria-hidden="true" />
        </span>
        You&apos;re on the list. Thanks!
      </p>
    )
  }

  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={(event) => {
        event.preventDefault()
        if (email.trim()) setSubscribed(true)
      }}
    >
      <Label htmlFor="footer-email" className="text-sm">
        Email address
      </Label>
      <div className="flex gap-2">
        <Input
          id="footer-email"
          type="email"
          required
          placeholder="you@example.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="min-w-0 flex-1"
        />
        <Button type="submit" className="shrink-0">
          Subscribe
        </Button>
      </div>
    </form>
  )
}

export { NewsletterForm }
