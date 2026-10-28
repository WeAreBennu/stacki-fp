import * as React from "react"

import { cn } from "@/lib/utils"

type EyebrowElement = "p" | "h2" | "h3" | "dt" | "legend" | "span" | "label"

// Small mono caps label above a page title, a section or a value.
function Eyebrow({
  as: Comp = "p",
  className,
  ...props
}: React.HTMLAttributes<HTMLElement> & { as?: EyebrowElement; htmlFor?: string }) {
  return (
    <Comp
      data-slot="eyebrow"
      className={cn("font-mono text-xs uppercase tracking-[0.18em] text-muted-foreground", className)}
      {...props}
    />
  )
}

export { Eyebrow }
