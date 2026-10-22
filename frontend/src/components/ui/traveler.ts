// Shared class strings for the technical-traveler look, so every page's
// labels, rules and page headers match.

// Small mono caps label above a section, column or value.
export const eyebrow = 'font-mono text-xs uppercase tracking-[0.18em] text-muted-foreground';

// Page header: eyebrow + h1 on the left, page-level facts on the right,
// closed by a heavy ink rule.
export const pageHeader = 'flex flex-wrap items-end justify-between gap-4 border-b border-foreground pb-4';

export const pageTitle = 'mt-1 text-3xl font-semibold tracking-tight';

// A plain bordered field or button in the traveler style.
export const fieldClass =
  'h-9 rounded-sm border border-input bg-card px-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring';

export const quietButton =
  'inline-flex h-9 items-center justify-center rounded-sm border border-input bg-card px-3 text-sm font-medium hover:bg-muted outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50';
