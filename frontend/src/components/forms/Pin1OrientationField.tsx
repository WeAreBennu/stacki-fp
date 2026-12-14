// Visual 4-corner Pin 1 selector and marking orientation control (#283).
import {
  isPin1OrientationValue,
  MARKING_ORIENTATIONS,
  PIN1_CORNERS,
  type MarkingOrientation,
  type Pin1Corner,
  type Pin1OrientationValue,
} from '@/lib/forms/pin1Orientation';
import { cn } from '@/lib/utils';

interface Pin1OrientationFieldProps {
  id: string;
  value: unknown;
  onChange: (value: Pin1OrientationValue) => void;
  disabled?: boolean;
  invalid?: boolean;
  describedBy?: string;
}

const CORNER_POSITION: Record<Pin1Corner, string> = {
  top_left: 'top-2 left-2',
  top_right: 'top-2 right-2',
  bottom_left: 'bottom-2 left-2',
  bottom_right: 'bottom-2 right-2',
};

const ROTATION_CLASS: Record<MarkingOrientation, string> = {
  '0': 'rotate-0',
  '90': 'rotate-90',
  '180': 'rotate-180',
  '270': '-rotate-90',
};

export function Pin1OrientationField({
  id,
  value,
  onChange,
  disabled = false,
  invalid = false,
  describedBy,
}: Pin1OrientationFieldProps) {
  const current = isPin1OrientationValue(value) ? value : null;
  const rotation: MarkingOrientation = current?.rotation ?? '0';

  const selectCorner = (corner: Pin1Corner) => {
    onChange({ corner, rotation });
  };

  const selectRotation = (nextRotation: MarkingOrientation) => {
    onChange({ corner: current?.corner ?? 'top_left', rotation: nextRotation });
  };

  return (
    <div id={id} className="flex flex-col gap-4" aria-describedby={describedBy}>
      <div className="flex flex-col gap-2">
        <p className="text-xs font-medium text-muted-foreground">Select Pin 1 corner on package</p>
        <div
          className={cn(
            'relative grid h-40 w-48 place-items-center rounded-md border-2 bg-card',
            invalid ? 'border-destructive' : 'border-border-strong',
          )}
        >
          {PIN1_CORNERS.map((corner) => {
            const active = current?.corner === corner.value;
            return (
              <button
                key={corner.value}
                type="button"
                disabled={disabled}
                aria-label={`Pin 1 corner: ${corner.label}`}
                aria-pressed={active}
                aria-invalid={invalid || undefined}
                onClick={() => selectCorner(corner.value)}
                className={cn(
                  'absolute grid size-11 cursor-pointer place-items-center rounded-full border text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50',
                  CORNER_POSITION[corner.value],
                  active
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-input bg-background text-muted-foreground hover:border-primary hover:text-foreground',
                )}
              >
                {active ? '1' : ''}
              </button>
            );
          })}
          <span
            aria-hidden="true"
            className={cn(
              'select-none font-mono text-xs font-semibold tracking-widest text-foreground transition-transform',
              ROTATION_CLASS[rotation],
            )}
          >
            MARKING
          </span>
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <p className="text-xs font-medium text-muted-foreground">Marking orientation relative to Pin 1</p>
        <div className="flex flex-wrap gap-2">
          {MARKING_ORIENTATIONS.map((opt) => {
            const active = current?.rotation === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                disabled={disabled}
                aria-pressed={active}
                aria-invalid={invalid || undefined}
                onClick={() => selectRotation(opt.value)}
                className={cn(
                  'min-h-9 cursor-pointer rounded-md border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50',
                  active
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-input bg-card text-foreground hover:border-primary hover:bg-accent',
                )}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
