"use client"

import * as React from "react"

function FooterYear() {
  const year = React.useSyncExternalStore(
    () => () => {},
    () => new Date().getFullYear().toString(),
    () => ""
  )

  return <p>© {year ? `${year} ` : ""}BookNook. All rights reserved.</p>
}

export { FooterYear }
