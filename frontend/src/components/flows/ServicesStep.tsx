// Services step: wafer prep and build types, then the builds of each ticked type.
import { BuildTypeGroup } from '@/components/flows/BuildTypeGroup';
import { ServiceCheck } from '@/components/flows/ServiceCheck';
import {
  changeBuildType,
  changeRemoveBuild,
  changeWaferPrep,
  type Confirm,
} from '@/components/flows/serviceChanges';
import { BUILD_TYPE_LABELS } from '@/lib/flows/buildSheet';
import type { Build, BuildType, FlowAnswers } from '@/lib/flows/types';

const TYPES = Object.keys(BUILD_TYPE_LABELS) as BuildType[];

interface ServicesStepProps {
  answers: FlowAnswers;
  errors: Record<string, string>;
  onChange(next: FlowAnswers): void;
  confirm: Confirm;
}

export function ServicesStep({ answers, errors, onChange, confirm }: ServicesStepProps) {
  // Applies a change only when it altered the answers (a cancel returns the same object).
  const update = async (run: (current: FlowAnswers) => Promise<FlowAnswers>) => {
    const next = await run(answers);
    if (next !== answers) onChange(next);
  };
  const ticked = TYPES.filter((type) => answers.builds.some((b) => b.type === type));

  return (
    <div className="space-y-6">
      <fieldset className="space-y-3">
        <legend className="text-base font-semibold">Services</legend>
        <ServiceCheck
          id="services-wafer-prep"
          label="Wafer prep"
          checked={answers.services.waferPrep}
          onCheckedChange={(on) => update((a) => changeWaferPrep(a, on, confirm))}
        />
        {TYPES.map((type) => (
          <ServiceCheck
            key={type}
            id={`services-type-${type}`}
            label={BUILD_TYPE_LABELS[type]}
            checked={ticked.includes(type)}
            onCheckedChange={(on) => update((a) => changeBuildType(a, type, on, confirm))}
          />
        ))}
      </fieldset>
      {ticked.map((type) => (
        <BuildTypeGroup
          key={type}
          type={type}
          answers={answers}
          errors={errors}
          onChange={onChange}
          onRemove={(build: Build) => update((a) => changeRemoveBuild(a, build, confirm))}
        />
      ))}
      {errors['services.order'] && (
        <p role="alert" className="text-sm text-destructive">
          {errors['services.order']}
        </p>
      )}
    </div>
  );
}
