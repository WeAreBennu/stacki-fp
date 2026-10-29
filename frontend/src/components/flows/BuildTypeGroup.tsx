// The builds of one type inside the services step, with its add button.
import { Plus } from 'lucide-react';
import { BuildRow } from '@/components/flows/BuildRow';
import { Button } from '@/components/ui/button';
import { BUILD_TYPE_LABELS, MAX_BUILDS } from '@/lib/flows/buildSheet';
import { addBuild, buildNameError } from '@/lib/flows/builds';
import type { Build, BuildType, FlowAnswers } from '@/lib/flows/types';
import { FIELDSET, LEGEND } from './flowStyles';

interface BuildTypeGroupProps {
  type: BuildType;
  answers: FlowAnswers;
  errors: Record<string, string>;
  onChange(next: FlowAnswers): void;
  onRemove(build: Build): void;
}

export function BuildTypeGroup({ type, answers, errors, onChange, onRemove }: BuildTypeGroupProps) {
  const label = BUILD_TYPE_LABELS[type];
  const builds = answers.builds.filter((b) => b.type === type);
  const atMax = answers.builds.length >= MAX_BUILDS;

  return (
    <fieldset className={`${FIELDSET} gap-4`}>
      <legend className={LEGEND}>{`${label} builds`}</legend>
      {builds.map((build) => (
        <BuildRow
          key={build.id}
          build={build}
          answers={answers}
          error={{
            name: buildNameError(answers, build.id) ?? errors[`builds.${build.id}.name`],
            dieArrival: errors[`builds.${build.id}.dieArrival`],
          }}
          onChange={onChange}
          onRemove={() => onRemove(build)}
        />
      ))}
      <Button
        type="button"
        variant="outline"
        disabled={atMax}
        className="self-start"
        onClick={() => onChange(addBuild(answers, type))}
      >
        <Plus aria-hidden="true" />
        {`Add another ${label} build`}
      </Button>
      {atMax && <p className="text-xs leading-4 text-muted-foreground">{`At most ${MAX_BUILDS} builds per order`}</p>}
    </fieldset>
  );
}
