// Shared class strings for the form engine's fields, so every question reads
// the same: SemiBold label, small muted help, the control, then the error.

// One question: label, help, control and error, 6px apart.
export const fieldStack = 'flex min-w-0 flex-col gap-1.5';

// The question's label (or legend), in the label style.
export const fieldLabel = 'text-sm leading-5 font-semibold text-foreground';

// The required asterisk after a label.
export const requiredMark = 'ml-0.5 text-destructive';

// Help between the label and the control.
export const fieldHelp = 'text-xs text-muted-foreground';

// A fieldset that groups several inputs answering one question.
export const fieldsetClass = 'flex min-w-0 flex-col gap-3 border-0 p-0';

// Mono for values read off a drawing or a record.
export const monoInput = 'font-mono tabular-nums';
