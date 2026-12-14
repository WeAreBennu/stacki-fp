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

export function isPin1OrientationValue(value: unknown): value is Pin1OrientationValue {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.corner === 'string' &&
    CORNER_LABELS.has(record.corner) &&
    typeof record.rotation === 'string' &&
    ROTATION_LABELS.has(record.rotation)
  );
}

export function formatPin1Orientation(value: Pin1OrientationValue): string {
  const corner = CORNER_LABELS.get(value.corner) as string;
  const rotation = ROTATION_LABELS.get(value.rotation) as string;
  return `Pin 1: ${corner}, Marking orientation: ${rotation}`;
}
