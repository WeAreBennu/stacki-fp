// QP class strings shared by the admin pages: buttons, filter chips, the
// ruled table, empty and error blocks, paging. Values follow the QP brand
// system (README and components/bundle.css of the style guide).

const focus = 'outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

const buttonBase = `inline-flex h-9 max-sm:min-h-11 items-center justify-center gap-1.5 whitespace-nowrap rounded-md border px-4 text-sm font-semibold transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0 ${focus}`;

// The one main action in a region: QP Red, darkening to Crimson on hover.
export const primaryButton = `${buttonBase} border-transparent bg-primary text-primary-foreground hover:bg-primary-hover`;

// Every other action: white with an input border, accent wash on hover.
export const outlineButton = `${buttonBase} border-input bg-card px-2.5 text-foreground shadow-xs hover:border-primary hover:bg-accent`;

// Delete: Crimson as text, border and accent wash, never a solid fill.
export const destructiveButton = `${buttonBase} border-destructive bg-accent px-2.5 text-destructive hover:bg-card`;

// Text-only action, such as "Clear search and filters".
export const linkButton = `inline-flex items-center rounded-sm text-sm font-semibold text-primary underline decoration-transparent underline-offset-4 transition-colors duration-150 hover:decoration-current ${focus}`;

export const smallButton = 'h-8 px-2.5';

// Filter chip: pressed is charcoal ink (not red), label in mono caps.
export const chip = `inline-flex h-8 max-sm:min-h-11 cursor-pointer items-center rounded-sm border border-input bg-card px-2.5 font-mono text-[11.2px] font-medium uppercase tracking-[0.05em] text-foreground transition-colors duration-150 hover:bg-accent aria-pressed:border-foreground aria-pressed:bg-foreground aria-pressed:text-card ${focus}`;

// Ruled table: 2px ink rules top and bottom, 1px hairlines between rows.
export const table = 'w-full border-collapse border-y-2 border-border-strong text-left text-sm';
export const th =
  'h-10 whitespace-nowrap border-b border-border-strong px-2 align-middle text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground first:pl-0 last:pr-0';
export const td = 'px-2 py-2.5 align-middle first:pl-0 last:pr-0';
export const tr = 'border-b border-border transition-colors duration-150 last:border-b-0 hover:bg-accent';
export const cellSub = 'text-xs text-muted-foreground';
export const mono = 'font-mono text-xs tabular-nums';

// Empty result between the two ink rules.
export const emptyBlock = 'border-y-2 border-border-strong px-4 py-10 text-center text-muted-foreground';

// Destructive notice: Crimson text and border on the accent wash.
export const alertDestructive =
  'flex flex-wrap items-start gap-3 rounded-md border border-destructive bg-accent px-4 py-3 text-sm text-destructive [&>svg]:mt-0.5 [&>svg]:size-4 [&>svg]:shrink-0';

// Page facts beside the title (counts), and staff page frame.
export const pageFacts = 'font-mono text-sm tabular-nums text-muted-foreground';
export const pageMain = 'flex flex-col gap-8 px-4 py-8 sm:px-8';

// Dialog header closed by the heavy rule, title at title-4.
export const dialogHeader = 'border-b-2 border-border-strong pb-3';
export const dialogTitle = 'text-[18px] leading-6 font-semibold';
export const dialogFooter = 'border-t border-border pt-4';

export const fieldLabel = 'text-sm font-semibold';

// Pagination: range and page in mono.
export const pagerCount = 'font-mono text-xs tabular-nums text-muted-foreground';
export const pagerPage = 'px-2 font-mono text-xs tabular-nums text-foreground';
