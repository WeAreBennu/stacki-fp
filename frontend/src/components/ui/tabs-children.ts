import * as React from "react"

// Passes shared state down to direct children (TabsList/TabsTrigger/TabsContent),
// leaving non-element children (text, null) untouched.
export function mapTabChildren(children: React.ReactNode, extraProps: Record<string, unknown>) {
  return React.Children.map(children, (child) =>
    React.isValidElement(child) ? React.cloneElement(child, extraProps as any) : child
  )
}
