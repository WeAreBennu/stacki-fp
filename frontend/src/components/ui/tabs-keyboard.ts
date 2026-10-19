import * as React from "react"

// The value of each TabsTrigger child, in render order, so the keyboard
// handler never needs to read state back out of the DOM.
export function getTabValues(children: React.ReactNode): string[] {
  return React.Children.toArray(children)
    .filter((child): child is React.ReactElement<{ value: string }> => React.isValidElement(child))
    .map((child) => child.props.value)
}

// Moves focus between tabs per the WAI-ARIA tabs pattern (arrow keys select
// and activate, wrapping at the ends): https://www.w3.org/WAI/ARIA/apg/patterns/tabs/
export function handleTabListKeyDown(
  event: React.KeyboardEvent<HTMLDivElement>,
  tabValues: string[],
  onValueChange?: (value: string) => void
) {
  if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return

  const tabs = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]'))
  const currentIndex = tabs.indexOf(document.activeElement as HTMLButtonElement)
  if (currentIndex === -1 || tabValues.length !== tabs.length) return

  event.preventDefault()
  const direction = event.key === "ArrowRight" ? 1 : -1
  const nextIndex = (currentIndex + direction + tabs.length) % tabs.length

  tabs[nextIndex].focus()
  onValueChange?.(tabValues[nextIndex])
}
