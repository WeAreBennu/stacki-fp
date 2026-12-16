// Pin 1 corner and marking orientation, picked on a drawing of the package (#283).
// Stores and shows only what was picked: a missing part is never filled in.
// FieldRenderer wraps it in the fieldset that names and describes the group.
import { Radio } from '@base-ui/react/radio';
import { RadioGroup } from '@/components/ui/radio-group';
import {
  isPin1Selection,
  MARKING_ORIENTATIONS,
  PIN1_CORNERS,
  type MarkingOrientation,
  type Pin1Corner,
  type Pin1Selection,
} from '@/lib/forms/pin1Orientation';
import { cn } from '@/lib/utils';

interface Pin1OrientationFieldProps {
  id: string;
  value: unknown;
  onChange: (value: Pin1Selection) => void;
  disabled?: boolean;
  invalid?: boolean;
}

interface PartProps {
  id: string;
  current: Pin1Selection;
  onChange: (value: Pin1Selection) => void;
  disabled: boolean;
  invalid: boolean;
}

const CORNER_POSITION: Record<Pin1Corner, string> = {
  top_left: 'top-0 left-0',
  top_right: 'top-0 right-0 flex-row-reverse',
  bottom_left: 'bottom-0 left-0',
  bottom_right: 'bottom-0 right-0 flex-row-reverse',
};

const THUMB_DOT_POSITION: Record<Pin1Corner, string> = {
  top_left: 'top-1 left-1',
  top_right: 'top-1 right-1',
  bottom_left: 'bottom-1 left-1',
  bottom_right: 'bottom-1 right-1',
};

const ROTATION_CLASS: Record<MarkingOrientation, string> = {
  '0': 'rotate-0',
  '90': 'rotate-90',
  '180': 'rotate-180',
  '270': '-rotate-90',
};

const partLabel = 'text-xs font-medium text-muted-foreground';
const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';
const pointer = 'cursor-pointer data-disabled:cursor-not-allowed data-disabled:opacity-50';

// The package from above. Each corner is a 44px target around a small dot; the
// picked one is filled and shows which corner it is. The dot marks the corner
// where pin 1 sits; it is not labelled as the pin itself.
function CornerPicker({ id, current, onChange, disabled, invalid }: PartProps) {
  return (
    <div className="flex flex-col gap-2">
      <p id={`${id}-corner`} className={partLabel}>Pin 1 corner, package seen from the top</p>
      <RadioGroup
        aria-labelledby={`${id}-corner`}
        value={current.corner ?? ''}
        onValueChange={(corner) => onChange({ ...current, corner: corner as Pin1Corner })}
        disabled={disabled}
        className={cn(
          'relative h-40 w-56 place-items-center rounded-md border-2 bg-card',
          invalid ? 'border-destructive' : 'border-border-strong',
        )}
      >
        {PIN1_CORNERS.map(({ value, label }) => (
          <Radio.Root
            key={value}
            value={value}
            aria-label={label}
            aria-invalid={invalid || undefined}
            className={cn('group absolute flex min-w-11 items-center rounded-md', CORNER_POSITION[value], pointer, focusRing)}
          >
            <span className="grid size-11 place-items-center">
              <span className="size-4 rounded-full border border-input bg-card transition-colors group-hover:border-primary group-data-checked:border-primary group-data-checked:bg-primary" />
            </span>
            <span className="hidden text-xs font-semibold text-foreground group-data-checked:inline">{label}</span>
          </Radio.Root>
        ))}
        {current.rotation && (
          <span
            aria-hidden="true"
            className={cn('pointer-events-none text-sm font-semibold text-foreground select-none', ROTATION_CLASS[current.rotation])}
          >
            MARKING
          </span>
        )}
      </RadioGroup>
    </div>
  );
}

// The same package in small, so each choice shows how the marking will read
// next to the picked corner.
function MarkingThumbnail({ corner, rotation }: { corner?: Pin1Corner; rotation: MarkingOrientation }) {
  return (
    <span aria-hidden="true" className="relative grid h-11 w-14 shrink-0 place-items-center rounded-sm border border-border-strong bg-card">
      {corner && <span className={cn('absolute size-1.5 rounded-full bg-foreground', THUMB_DOT_POSITION[corner])} />}
      <span className={cn('text-xs leading-none font-semibold text-foreground', ROTATION_CLASS[rotation])}>ABC</span>
    </span>
  );
}

function OrientationPicker({ id, current, onChange, disabled, invalid }: PartProps) {
  return (
    <div className="flex flex-col gap-2">
      <p id={`${id}-rotation`} className={partLabel}>How the marking reads on the package</p>
      <RadioGroup
        aria-labelledby={`${id}-rotation`}
        value={current.rotation ?? ''}
        onValueChange={(rotation) => onChange({ ...current, rotation: rotation as MarkingOrientation })}
        disabled={disabled}
        className="relative grid-cols-1 gap-2 min-[420px]:grid-cols-2"
      >
        {MARKING_ORIENTATIONS.map(({ value, label }) => (
          <Radio.Root
            key={value}
            value={value}
            aria-label={label}
            aria-invalid={invalid || undefined}
            className={cn(
              'flex items-center gap-3 rounded-md border bg-card p-2 text-sm transition-colors hover:border-primary data-checked:border-primary data-checked:bg-accent data-checked:font-semibold data-checked:ring-1 data-checked:ring-primary',
              invalid ? 'border-destructive' : 'border-input',
              pointer,
              focusRing,
            )}
          >
            <MarkingThumbnail corner={current.corner} rotation={value} />
            {label}
          </Radio.Root>
        ))}
      </RadioGroup>
    </div>
  );
}

export function Pin1OrientationField({ id, value, onChange, disabled = false, invalid = false }: Pin1OrientationFieldProps) {
  const current: Pin1Selection = isPin1Selection(value) ? value : {};
  // With one part picked, only the missing one is marked.
  const complete = Boolean(current.corner && current.rotation);
  const marks = (picked: unknown) => invalid && (complete || !picked);

  return (
    <div id={id} className="flex flex-col gap-4">
      <CornerPicker id={id} current={current} onChange={onChange} disabled={disabled} invalid={marks(current.corner)} />
      <OrientationPicker id={id} current={current} onChange={onChange} disabled={disabled} invalid={marks(current.rotation)} />
    </div>
  );
}
