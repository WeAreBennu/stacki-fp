// The "Add another build?" step: pick a build type to add, or continue or go back.
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { BUILD_TYPE_LABELS } from '@/lib/flows/buildSheet';
import type { BuildType } from '@/lib/flows/types';
import { FLOW_NAV } from './flowStyles';

interface AddAnotherBuildProps {
  onAdd(type: BuildType): void;
  onContinue(): void;
  onBack(): void;
}

const TYPES = Object.keys(BUILD_TYPE_LABELS) as BuildType[];

export function AddAnotherBuild({ onAdd, onContinue, onBack }: AddAnotherBuildProps) {
  return (
    <div className="flex flex-col gap-4 rounded-lg border border-border bg-card p-6">
      <h2 className="text-title-4">Add another build?</h2>
      <div className="flex flex-col gap-2">
        {TYPES.map((type) => (
          <Button key={type} type="button" variant="outline" className="w-full" onClick={() => onAdd(type)}>
            <Plus aria-hidden="true" />
            {`Add a ${BUILD_TYPE_LABELS[type]} build`}
          </Button>
        ))}
      </div>
      <div className={FLOW_NAV}>
        <Button type="button" variant="outline" onClick={onBack}>Back</Button>
        <Button type="button" onClick={onContinue}>Continue</Button>
      </div>
    </div>
  );
}
