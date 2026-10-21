// One build in the services step: name, die arrival and remove.
// Errors arrive already merged: live name checks plus server errors.
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { DIE_ARRIVAL_LABELS } from '@/lib/flows/buildSheet';
import { renameBuild, setDieArrival } from '@/lib/flows/builds';
import type { Build, DieArrival, FlowAnswers } from '@/lib/flows/types';

interface BuildRowProps {
  build: Build;
  answers: FlowAnswers;
  error: { name?: string; dieArrival?: string };
  onChange(next: FlowAnswers): void;
  onRemove(): void;
}

const ARRIVALS = Object.keys(DIE_ARRIVAL_LABELS) as DieArrival[];

export function BuildRow({ build, answers, error, onChange, onRemove }: BuildRowProps) {
  const nameId = `build-name-${build.id}`;
  const dieId = `build-die-${build.id}`;
  const arrivals = ARRIVALS.filter((a) => a !== 'wafer_prep' || answers.services.waferPrep);

  return (
    <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-start">
      <div className="space-y-1">
        <Label htmlFor={nameId}>Build name</Label>
        <Input
          id={nameId}
          value={build.name}
          aria-invalid={error.name ? true : undefined}
          aria-describedby={error.name ? `${nameId}-error` : undefined}
          onChange={(e) => onChange(renameBuild(answers, build.id, e.target.value))}
        />
        {error.name && (
          <p id={`${nameId}-error`} className="text-sm text-destructive">
            {error.name}
          </p>
        )}
      </div>
      <div className="space-y-1">
        <Label htmlFor={dieId}>How will the die arrive?</Label>
        <select
          id={dieId}
          value={build.dieArrival ?? ''}
          aria-invalid={error.dieArrival ? true : undefined}
          aria-describedby={error.dieArrival ? `${dieId}-error` : undefined}
          onChange={(e) =>
            onChange(
              setDieArrival(
                answers,
                build.id,
                e.target.value === '' ? null : (e.target.value as DieArrival),
              ),
            )
          }
          className="h-9 w-full rounded-md border border-input bg-transparent px-2.5 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive"
        >
          <option value="">Choose...</option>
          {arrivals.map((a) => (
            <option key={a} value={a}>
              {DIE_ARRIVAL_LABELS[a]}
            </option>
          ))}
        </select>
        {error.dieArrival && (
          <p id={`${dieId}-error`} className="text-sm text-destructive">
            {error.dieArrival}
          </p>
        )}
      </div>
      <Button
        type="button"
        variant="ghost"
        aria-label={`Remove ${build.name}`}
        onClick={onRemove}
      >
        Remove
      </Button>
    </div>
  );
}
