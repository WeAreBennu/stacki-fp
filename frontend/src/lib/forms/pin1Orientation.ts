// Pin 1 corner and marking orientation value helpers (#283).

export type Pin1Corner = 'top_left' | 'top_right' | 'bottom_left' | 'bottom_right';
export type MarkingOrientation = '0' | '90' | '180' | '270';

export interface Pin1OrientationValue {
  corner: Pin1Corner;
  rotation: MarkingOrientation;
}

export const PIN1_CORNERS: ReadonlyArray<{ value: Pin1Corner; label: string }> = [
  { value: 'top_left', label: 'Top-left' },
  { value: 'top_right', label: 'Top-right' },
  { value: 'bottom_left', label: 'Bottom-left' },
  { value: 'bottom_right', label: 'Bottom-right' },
];

export const MARKING_ORIENTATIONS: ReadonlyArray<{ value: MarkingOrientation; label: string }> = [
  { value: '0', label: '0 deg (horizontal)' },
  { value: '90', label: '90 deg (clockwise)' },
  { value: '180', label: '180 deg (upside down)' },
  { value: '270', label: '270 deg (counter-clockwise)' },
];

const CORNER_LABELS = new Map<string, string>(PIN1_CORNERS.map((c) => [c.value, c.label]));
const ROTATION_LABELS = new Map<string, string>(MARKING_ORIENTATIONS.map((r) => [r.value, r.label]));

// What the user has picked so far: one part or both. Drafts may hold it, but
// only a complete value (Pin1OrientationValue) can be submitted.
export type Pin1Selection = Partial<Pin1OrientationValue>;

const PART_LABELS = new Map<string, ReadonlyMap<string, string>>([
  ['corner', CORNER_LABELS],
  ['rotation', ROTATION_LABELS],
]);

// At least one part picked, every part one of the offered choices, nothing else.
export function isPin1Selection(value: unknown): value is Pin1Selection {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const parts = Object.entries(value);
  return parts.length > 0 && parts.every(([part, choice]) => PART_LABELS.get(part)?.has(choice) === true);
}

export function isPin1OrientationValue(value: unknown): value is Pin1OrientationValue {
  return isPin1Selection(value) && value.corner !== undefined && value.rotation !== undefined;
}

// The error for a stored value that is neither blank nor complete.
export function checkPin1Value(label: string, value: unknown): string | undefined {
  if (value === undefined || value === null || value === '' || isPin1OrientationValue(value)) return undefined;
  return `${label}: select both the Pin 1 corner and the marking orientation`;
}

const labelOf = (labels: ReadonlyMap<string, string>, choice = '') => labels.get(choice) ?? 'not selected';

export function formatPin1Orientation({ corner, rotation }: Pin1Selection): string {
  return `Pin 1: ${labelOf(CORNER_LABELS, corner)}, Marking orientation: ${labelOf(ROTATION_LABELS, rotation)}`;
}
