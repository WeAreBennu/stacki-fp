// One build in the services step: name, die arrival and remove.
// The name is checked as it is typed; a new build has none yet, so its blank
// name is only an error once typed in or when Next reports it.
import { useState } from 'react';
import { ChevronDown, CircleAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { DIE_ARRIVAL_LABELS } from '@/lib/flows/buildSheet';
import { buildDisplayName, buildNameError, renameBuild, setDieArrival } from '@/lib/flows/builds';
import type { Build, DieArrival, FlowAnswers } from '@/lib/flows/types';
import { FIELD_ERROR } from './flowStyles';

interface BuildRowProps {
  build: Build;
  answers: FlowAnswers;
  error: { name?: string; dieArrival?: string };
  onChange(next: FlowAnswers): void;
  onRemove(): void;
}

const ARRIVALS = Object.keys(DIE_ARRIVAL_LABELS) as DieArrival[];

export function BuildRow({ build, answers, error, onChange, onRemove }: BuildRowProps) {
  const [nameEntered, setNameEntered] = useState(build.name !== '');
  const nameError = (nameEntered ? buildNameError(answers, build.id) : null) ?? error.name;
  const nameId = `build-name-${build.id}`;
  const dieId = `build-die-${build.id}`;
  const arrivals = ARRIVALS.filter((a) => a !== 'wafer_prep' || answers.services.waferPrep);

  return (
    <div className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-start">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={nameId}>Build name</Label>
        <Input
          id={nameId}
          value={build.name}
          placeholder="Enter a build name"
          aria-invalid={nameError ? true : undefined}
          aria-describedby={nameError ? `${nameId}-error` : undefined}
          onChange={(e) => {
            setNameEntered(true);
            onChange(renameBuild(answers, build.id, e.target.value));
          }}
        />
        {nameError && (
          <p id={`${nameId}-error`} className={FIELD_ERROR}>
            <CircleAlert aria-hidden="true" className="size-3 shrink-0" />
            {nameError}
          </p>
        )}
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={dieId}>How will the die arrive?</Label>
        <div className="relative">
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
            className="h-9 w-full appearance-none rounded-md border border-input bg-card pr-8 pl-2.5 text-sm text-foreground shadow-xs aria-invalid:border-destructive aria-invalid:ring-1 aria-invalid:ring-destructive"
          >
            <option value="">Choose...</option>
            {arrivals.map((a) => (
              <option key={a} value={a}>
                {DIE_ARRIVAL_LABELS[a]}
              </option>
            ))}
          </select>
          <ChevronDown
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 right-2.5 size-4 -translate-y-1/2 text-foreground"
          />
        </div>
        {error.dieArrival && (
          <p id={`${dieId}-error`} className={FIELD_ERROR}>
            <CircleAlert aria-hidden="true" className="size-3 shrink-0" />
            {error.dieArrival}
          </p>
        )}
      </div>
      <Button
        type="button"
        variant="ghost"
        className="justify-self-start sm:mt-[26px]"
        aria-label={`Remove ${buildDisplayName(answers.builds, build)}`}
        onClick={onRemove}
      >
        Remove
      </Button>
    </div>
  );
}
