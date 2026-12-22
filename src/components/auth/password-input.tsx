"use client"

import * as React from "react"
import { Eye, EyeOff } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"

type PasswordInputProps = {
  /** id of the input — also connects the <Label htmlFor> to it. */
  id: string
  value: string
  onValueChange: (value: string) => void
  placeholder?: string
  autoComplete?: string
  /** true when the field currently has a validation error. */
  invalid?: boolean
  /** id of the error text element, for screen readers. */
  errorId?: string
}

/**
 * Password field with a show/hide eye button.
 * Reused by both Login and Register forms so the toggle logic
 * is written only once.
 */
function PasswordInput({
  id,
  value,
  onValueChange,
  placeholder,
  autoComplete,
  invalid,
  errorId,
}: PasswordInputProps) {
  const [visible, setVisible] = React.useState(false)

  return (
    <div className="relative">
      <Input
        id={id}
        type={visible ? "text" : "password"}
        autoComplete={autoComplete}
        required
        placeholder={placeholder}
        value={value}
        onChange={(event) => onValueChange(event.target.value)}
        aria-invalid={invalid ? true : undefined}
        aria-describedby={errorId ? errorId : undefined}
        className="pr-10"
      />
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        className="absolute top-1/2 right-1 -translate-y-1/2 text-muted-foreground"
        aria-label={visible ? "Hide password" : "Show password"}
        onClick={() => setVisible((current) => !current)}
      >
        {visible ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
      </Button>
    </div>
  )
}

export { PasswordInput }
