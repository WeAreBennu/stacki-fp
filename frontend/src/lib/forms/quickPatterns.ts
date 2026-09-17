// Shared regex presets for quick-add UI (field validation, conditional logic)

export interface QuickPattern {
  label: string;
  pattern: string;
  message: string;
}

export const QUICK_TEXT_PATTERNS: QuickPattern[] = [
  { label: 'Letters only', pattern: '^[A-Za-z\\s]+$', message: 'Only letters and spaces allowed' },
  { label: 'Numbers only', pattern: '^[0-9]+$', message: 'Only numbers allowed' },
  { label: 'Uppercase + numbers', pattern: '^[A-Z0-9]+$', message: 'Only uppercase letters and numbers' },
  { label: 'Phone (US)', pattern: '^\\d{3}-\\d{3}-\\d{4}$', message: 'Format: 123-456-7890' },
];
