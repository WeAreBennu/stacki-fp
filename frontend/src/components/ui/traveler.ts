// Shared class strings for the QP look, so every page's labels, rules and
// page headers match.

// Eyebrow: Fira Sans SemiBold 12 caps above a page title, section or value.
export const eyebrow = 'text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground';

// Page header: eyebrow + h1 on the left, page-level facts on the right,
// closed by the 2px charcoal rule.
export const pageHeader = 'flex flex-wrap items-end justify-between gap-4 border-b-2 border-border-strong pb-4';

export const pageTitle = 'mt-1 text-title-1';

// A plain bordered field or button in the QP style.
export const fieldClass =
  'h-9 rounded-md border border-input bg-card px-2.5 text-sm shadow-xs outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

export const quietButton =
  'inline-flex h-9 max-sm:min-h-11 items-center justify-center gap-1.5 rounded-md border border-input bg-card px-2.5 text-sm font-semibold shadow-xs transition-colors duration-150 hover:bg-accent outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50';
