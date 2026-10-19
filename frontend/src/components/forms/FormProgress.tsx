// Multi-step form progress indicator

import { Progress } from '@/components/ui/progress';

interface FormProgressProps {
  currentStep: number;
  totalSteps: number;
}

export function FormProgress({ currentStep, totalSteps }: FormProgressProps) {
  return (
    <div className="space-y-2">
      <Progress
        value={currentStep + 1}
        max={totalSteps}
        aria-label="Form progress"
        aria-valuetext={`Step ${currentStep + 1} of ${totalSteps}`}
      />
      <p className="text-center text-sm text-muted-foreground" role="status">
        Step {currentStep + 1} of {totalSteps}
      </p>
    </div>
  );
}
