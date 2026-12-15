// Puts the reader at the start of a runner step that just opened: scrolls its
// heading near the top of the window and moves focus to it, so keyboard and
// screen reader users land on the new step instead of the old scroll position.

// The window parts this needs, passed in so tests can stand in for them.
export interface ScrollView {
  scrollY: number;
  innerHeight?: number;
  scrollTo(options: ScrollToOptions): void;
  matchMedia?: (query: string) => Pick<MediaQueryList, 'matches'>;
}

// Room left above the heading so it does not touch the window edge.
const TOP_GAP = 16;
const REDUCED_MOTION = '(prefers-reduced-motion: reduce)';

// The step's heading, or the legend of the services step, which has none.
const START_SELECTOR = 'h2, legend';
const FOCUSABLE_SELECTOR =
  'input:not([disabled]), textarea:not([disabled]), select:not([disabled]), button:not([disabled]), [tabindex]:not([tabindex="-1"])';

// A field with an error: its wrapper, which group fields also have, or the control itself.
const INVALID_WRAPPER_SELECTOR = '[data-invalid="true"]';
const INVALID_SELECTOR = `[aria-invalid="true"], ${INVALID_WRAPPER_SELECTOR}`;
const ENABLED_INVALID_SELECTOR = '[aria-invalid="true"]:not([disabled]):not([data-disabled])';

function scrollBehavior(view: ScrollView): ScrollBehavior {
  return view.matchMedia?.(REDUCED_MOTION).matches ? 'auto' : 'smooth';
}

function scrollToTopOf(element: Element, view: ScrollView): void {
  const top = Math.max(0, element.getBoundingClientRect().top + view.scrollY - TOP_GAP);
  view.scrollTo({ top, behavior: scrollBehavior(view) });
}

function scrollToCenterOf(element: Element, view: ScrollView): void {
  const rect = element.getBoundingClientRect();
  const offset = view.innerHeight ? Math.max(TOP_GAP, (view.innerHeight - rect.height) / 2) : TOP_GAP;
  const top = Math.max(0, rect.top + view.scrollY - offset);
  view.scrollTo({ top, behavior: scrollBehavior(view) });
}

function focusElement(element: HTMLElement): void {
  if (!element.hasAttribute('tabindex')) element.tabIndex = -1;
  element.focus({ preventScroll: true });
}

// A page reopened after a failed submit focuses its first invalid field
// itself (FlowPageView), so the step is left as it is then.
export function enterStep(container: HTMLElement | null, view: ScrollView): void {
  if (!container || container.querySelector(INVALID_SELECTOR)) return;
  const start = container.querySelector<HTMLElement>(START_SELECTOR);
  scrollToTopOf(start ?? container, view);
  if (!start) return;
  focusElement(start);
}

// The control to focus for an invalid field. The marked control comes first, so
// a help button above it is skipped; a group has none and uses its first control.
function controlOfInvalid(invalid: HTMLElement): HTMLElement | null {
  if (!invalid.matches(INVALID_WRAPPER_SELECTOR)) return invalid;
  return (
    invalid.querySelector<HTMLElement>(ENABLED_INVALID_SELECTOR) ??
    invalid.querySelector<HTMLElement>(FOCUSABLE_SELECTOR)
  );
}

// Brings the first invalid field into view and focuses it when a page opens
// with errors or blocks Next.
export function scrollToFirstInvalid(container: HTMLElement | null): void {
  const invalid = container?.querySelector<HTMLElement>(INVALID_SELECTOR);
  if (!invalid) return;
  const control = controlOfInvalid(invalid);
  (control ?? invalid).scrollIntoView?.({ block: 'center' });
  if (control) {
    control.focus({ preventScroll: true });
  } else {
    focusElement(invalid);
  }
}

// Scrolls a specific field into view and focuses its control (or the field
// wrapper itself when the control is disabled, such as a calculated field).
export function focusStepField(container: HTMLElement | null, fieldId: string, view: ScrollView): boolean {
  if (!container) return false;
  const wrapper = Array.from(container.querySelectorAll<HTMLElement>('[data-field-id]')).find(
    (el) => el.dataset.fieldId === fieldId,
  );
  if (!wrapper) return false;
  scrollToCenterOf(wrapper, view);
  const control = wrapper.querySelector<HTMLElement>(FOCUSABLE_SELECTOR);
  if (control) {
    control.focus({ preventScroll: true });
  } else {
    focusElement(wrapper);
  }
  return true;
}
