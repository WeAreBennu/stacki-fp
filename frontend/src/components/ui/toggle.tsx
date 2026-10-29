import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

// QP toggle. The chip variant is the filter chip: Fira Mono caps, radius-sm,
// card with an input border when off; filled charcoal (ink, not red) when on,
// so red stays the action colour. State is also exposed as aria-pressed.
const toggleVariants = cva(
  "inline-flex items-center justify-center gap-1.5 rounded-md text-sm font-semibold text-foreground transition-colors duration-150 hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50 data-[state=on]:bg-accent data-[state=on]:text-accent-foreground [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-transparent",
        outline:
          "border border-input bg-card shadow-xs hover:bg-accent",
        chip:
          "rounded-sm border border-input bg-card font-mono text-[0.7rem]/4 font-medium tracking-[0.05em] uppercase data-[state=on]:border-foreground data-[state=on]:bg-foreground data-[state=on]:text-card data-[state=on]:hover:bg-foreground",
      },
      size: {
        default: "h-9 px-3",
        sm: "h-8 px-2",
        lg: "h-10 px-3",
      },
    },
    // A chip is control-sm (32px) unless a size is asked for.
    compoundVariants: [
      { variant: "chip", size: "default", class: "h-8 px-2.5" },
    ],
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

interface ToggleProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof toggleVariants> {
  pressed?: boolean
  onPressedChange?: (pressed: boolean) => void
}

const Toggle = React.forwardRef<HTMLButtonElement, ToggleProps>(
  ({ className, variant, size, pressed, onPressedChange, ...props }, ref) => {
    const [isPressed, setIsPressed] = React.useState(pressed || false)
    const currentPressed = pressed !== undefined ? pressed : isPressed

    const handleClick = () => {
      const newPressed = !currentPressed
      if (pressed === undefined) {
        setIsPressed(newPressed)
      }
      onPressedChange?.(newPressed)
    }

    return (
      <button
        ref={ref}
        type="button"
        data-state={currentPressed ? "on" : "off"}
        aria-pressed={currentPressed}
        className={cn(toggleVariants({ variant, size, className }))}
        onClick={handleClick}
        {...props}
      />
    )
  }
)
Toggle.displayName = "Toggle"

export { Toggle, toggleVariants }
