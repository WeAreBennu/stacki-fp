import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

// An inline message in the page flow. A 16px lucide icon leads (place it as
// the first child); the rest of the children sit beside it.
//  - default: neutral notices (the edit-conflict panel)
//  - destructive: load and save failures, accent wash with Crimson text
//  - success: saved notices; announced politely (role="status")
//  - caution: compliance cautions only; the icon sits in a QP Yellow tile
const alertVariants = cva(
  "relative w-full rounded-md border px-4 py-3 text-sm [&>svg+div]:translate-y-[-3px] [&>svg]:absolute [&>svg]:left-4 [&>svg]:top-3.5 [&>svg]:text-foreground [&>svg~*]:pl-7",
  {
    variants: {
      variant: {
        default: "border-border bg-card text-foreground",
        destructive:
          "border-destructive bg-accent text-destructive [&>svg]:text-destructive",
        success: "border-success bg-card text-foreground [&>svg]:text-success",
        caution:
          "overflow-hidden border-border bg-card py-3 pr-4 pl-15 text-foreground [&>svg+div]:translate-y-0 [&>svg]:inset-y-0 [&>svg]:left-0 [&>svg]:top-0 [&>svg]:h-full [&>svg]:w-11 [&>svg]:bg-highlight [&>svg]:px-3 [&>svg]:text-highlight-foreground [&>svg~*]:pl-0",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

const Alert = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & VariantProps<typeof alertVariants>
>(({ className, variant, ...props }, ref) => (
  <div
    ref={ref}
    role={variant === "success" ? "status" : "alert"}
    className={cn(alertVariants({ variant }), className)}
    {...props}
  />
))
Alert.displayName = "Alert"

const AlertTitle = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLHeadingElement>
>(({ className, ...props }, ref) => (
  <h5
    ref={ref}
    className={cn("mb-0.5 font-semibold leading-5", className)}
    {...props}
  />
))
AlertTitle.displayName = "AlertTitle"

const AlertDescription = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLParagraphElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn("text-sm [&_p]:leading-5", className)}
    {...props}
  />
))
AlertDescription.displayName = "AlertDescription"

export { Alert, AlertTitle, AlertDescription }
