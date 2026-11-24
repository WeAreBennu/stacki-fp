// Puts the reader at the start of a runner step that just opened: scrolls its
// heading near the top of the window and moves focus to it, so keyboard and
// screen reader users land on the new step instead of the old scroll position.

// The window parts this needs, passed in so tests can stand in for them.
export interface ScrollView {
  scrollY: number;
  scrollTo(options: ScrollToOptions): void;
  matchMedia?: (query: string) => Pick<MediaQueryList, 'matches'>;
}

// Room left above the heading so it does not touch the window edge.
const TOP_GAP = 16;
const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

// The step's heading, or the legend of the services step, which has none.
const START_SELECTOR = 'h2, legend';

function scrollBehavior(view: ScrollView): ScrollBehavior {
  return view.matchMedia?.(REDUCED_MOTION).matches ? 'auto' : 'smooth';
}

function scrollToTopOf(element: Element, view: ScrollView): void {
  const top = Math.max(0, element.getBoundingClientRect().top + view.scrollY - TOP_GAP);
  view.scrollTo({ top, behavior: scrollBehavior(view) });
}

// A page reopened after a failed submit focuses its first invalid field
// itself (FlowPageView), so the step is left as it is then.
export function enterStep(container: HTMLElement | null, view: ScrollView): void {
  if (!container || container.querySelector('[aria-invalid="true"]')) return;
  const start = container.querySelector<HTMLElement>(START_SELECTOR);
  scrollToTopOf(start ?? container, view);
  if (!start) return;
  if (!start.hasAttribute('tabindex')) start.tabIndex = -1;
  start.focus({ preventScroll: true });
}
