import { mergeProps } from "@base-ui/react/merge-props"
import { useRender } from "@base-ui/react/use-render"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

// QP tag: Fira Mono Medium 11.2px caps, 20px high, radius-sm. The mark size
// is written as text-[0.7rem]/4 because tailwind-merge reads text-mark as a
// colour and would drop it. Filled variants label a thing; status variants
// are coloured text only (always with the status word), so each holds 4.5:1
// on card, background and accent.
const badgeVariants = cva(
  "group/badge inline-flex h-5 w-fit shrink-0 items-center justify-center gap-1 overflow-hidden rounded-sm border border-transparent px-1.5 font-mono text-[0.7rem]/4 font-medium tracking-[0.05em] uppercase whitespace-nowrap transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring has-data-[icon=inline-end]:pr-1 has-data-[icon=inline-start]:pl-1 aria-invalid:border-destructive [&>svg]:pointer-events-none [&>svg]:size-3!",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground [a]:hover:bg-primary-hover",
        secondary:
          "bg-secondary text-secondary-foreground [a]:hover:bg-border",
        destructive: "bg-accent text-destructive",
        outline:
          "border-input bg-transparent text-foreground [a]:hover:bg-accent",
        ghost: "bg-transparent text-foreground hover:bg-accent",
        link: "bg-transparent text-primary underline-offset-4 hover:underline",
        // Caution tags only (QP Yellow with black).
        highlight: "bg-highlight text-highlight-foreground",
        // Status marks: coloured text, no fill.
        success: "bg-transparent px-0 text-success",
        warning: "bg-transparent px-0 text-warning",
        info: "bg-transparent px-0 text-info",
        danger: "bg-transparent px-0 text-destructive",
        muted: "bg-transparent px-0 text-muted-foreground",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

function Badge({
  className,
  variant = "default",
  render,
  ...props
}: useRender.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return useRender({
    defaultTagName: "span",
    props: mergeProps<"span">(
      {
        className: cn(badgeVariants({ variant }), className),
      },
      props
    ),
    render,
    state: {
      slot: "badge",
      variant,
    },
  })
}

export { Badge, badgeVariants }
