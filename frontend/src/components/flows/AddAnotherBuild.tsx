// The "Add another build?" step: pick a build type to add, or continue or go back.
import { Button } from '@/components/ui/button';
import { BUILD_TYPE_LABELS } from '@/lib/flows/buildSheet';
import type { BuildType } from '@/lib/flows/types';

interface AddAnotherBuildProps {
  onAdd(type: BuildType): void;
  onContinue(): void;
  onBack(): void;
}

const TYPES = Object.keys(BUILD_TYPE_LABELS) as BuildType[];

export function AddAnotherBuild({ onAdd, onContinue, onBack }: AddAnotherBuildProps) {
  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-lg font-semibold">Add another build?</h2>
      <div className="flex flex-col gap-2">
        {TYPES.map((type) => (
          <Button key={type} type="button" variant="outline" onClick={() => onAdd(type)}>
            {`Add a ${BUILD_TYPE_LABELS[type]} build`}
          </Button>
        ))}
      </div>
      <div className="flex gap-2">
        <Button type="button" onClick={onContinue}>Continue</Button>
        <Button type="button" variant="outline" onClick={onBack}>Back</Button>
      </div>
    </div>
  );
}
