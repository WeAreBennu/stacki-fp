// Services step: wafer prep and build types, then the builds of each ticked type.
import { BUILD_TYPE_DESCRIPTIONS, WAFER_PREP_DESCRIPTION } from '@/lib/flows/serviceDescriptions';
import { CircleAlert } from 'lucide-react';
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
import { FIELD_ERROR, FIELDSET, LEGEND } from './flowStyles';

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
    <div className="flex flex-col gap-6">
      <fieldset className={FIELDSET}>
        <legend className={LEGEND}>Services</legend>
        <ServiceCheck
          id="services-wafer-prep"
          label="Wafer prep"
          description={WAFER_PREP_DESCRIPTION}
          checked={answers.services.waferPrep}
          onCheckedChange={(on) => update((a) => changeWaferPrep(a, on, confirm))}
        />
        {TYPES.map((type) => (
          <ServiceCheck
            key={type}
            id={`services-type-${type}`}
            label={BUILD_TYPE_LABELS[type]}
            description={BUILD_TYPE_DESCRIPTIONS[type]}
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
        <p role="alert" className={FIELD_ERROR}>
          <CircleAlert aria-hidden="true" className="size-3 shrink-0" />
          {errors['services.order']}
        </p>
      )}
    </div>
  );
}
