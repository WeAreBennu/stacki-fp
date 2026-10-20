import type * as React from "react"

export type TabsControlProps = {
  currentValue?: string
  onValueChange?: (value: string) => void
  baseId?: string
}

export type TabsListProps = React.HTMLAttributes<HTMLDivElement> & TabsControlProps

export type TabsTriggerProps = React.ButtonHTMLAttributes<HTMLButtonElement> &
  TabsControlProps & { value: string }

export type TabsContentProps = React.HTMLAttributes<HTMLDivElement> &
  TabsControlProps & { value: string }
