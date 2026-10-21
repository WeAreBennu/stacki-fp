import * as React from "react"

import { cn } from "@/lib/utils"
import { mapTabChildren } from "./tabs-children"
import { getTabValues, handleTabListKeyDown } from "./tabs-keyboard"
import type { TabsContentProps, TabsListProps, TabsTriggerProps } from "./tabs-types"

const Tabs = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & { defaultValue?: string; value?: string; onValueChange?: (value: string) => void }
>(({ className, children, defaultValue, value, onValueChange, ...props }, ref) => {
  const [selectedValue, setSelectedValue] = React.useState(defaultValue || "")
  const currentValue = value !== undefined ? value : selectedValue
  const baseId = React.useId()

  const handleValueChange = (newValue: string) => {
    if (value === undefined) {
      setSelectedValue(newValue)
    }
    onValueChange?.(newValue)
  }

  return (
    <div ref={ref} className={cn("w-full", className)} data-value={currentValue} {...props}>
      {mapTabChildren(children, { currentValue, onValueChange: handleValueChange, baseId })}
    </div>
  )
})
Tabs.displayName = "Tabs"

const TabsList = React.forwardRef<HTMLDivElement, TabsListProps>(
  ({ className, children, currentValue, onValueChange, baseId, onKeyDown, ...props }, ref) => (
    <div
      ref={ref}
      {...props}
      role="tablist"
      onKeyDown={(event) => {
        onKeyDown?.(event)
        handleTabListKeyDown(event, getTabValues(children), onValueChange)
      }}
      className={cn(
        // gap-1 matches p-1 so tabs never touch each other or the edge.
        // text-foreground, not muted: muted text on bg-muted is only 4.05:1.
        "inline-flex h-9 items-center justify-center gap-1 rounded-lg bg-muted p-1 text-foreground",
        className
      )}
    >
      {mapTabChildren(children, { currentValue, onValueChange, baseId })}
    </div>
  )
)
TabsList.displayName = "TabsList"

const TabsTrigger = React.forwardRef<HTMLButtonElement, TabsTriggerProps>(
  ({ className, value, currentValue, onValueChange, baseId, ...props }, ref) => {
    const isActive = currentValue === value

    return (
      <button
        ref={ref}
        type="button"
        role="tab"
        id={`${baseId}-tab-${value}`}
        aria-controls={`${baseId}-panel-${value}`}
        aria-selected={isActive}
        tabIndex={isActive ? 0 : -1}
        data-state={isActive ? "active" : "inactive"}
        className={cn(
          "inline-flex items-center justify-center whitespace-nowrap rounded-md px-3 py-1 text-sm font-medium ring-offset-background transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50",
          isActive
            ? "bg-background text-foreground shadow"
            : "hover:bg-background/50 hover:text-foreground",
          className
        )}
        onClick={() => onValueChange?.(value)}
        {...props}
      />
    )
  }
)
TabsTrigger.displayName = "TabsTrigger"

const TabsContent = React.forwardRef<HTMLDivElement, TabsContentProps>(
  ({ className, value, currentValue, onValueChange: _onValueChange, baseId, ...props }, ref) => {
    if (currentValue !== value) return null

    return (
      <div
        ref={ref}
        role="tabpanel"
        id={`${baseId}-panel-${value}`}
        aria-labelledby={`${baseId}-tab-${value}`}
        className={cn("mt-2 ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2", className)}
        {...props}
      />
    )
  }
)
TabsContent.displayName = "TabsContent"

export { Tabs, TabsList, TabsTrigger, TabsContent }
