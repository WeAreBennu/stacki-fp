// Multi-step navigation
// Tracks the current step and exposes conditional-aware navigation

import { useState } from 'react';
import type { FormStep, EvaluationContext } from '@/lib/forms/types';
import { shouldShowStep } from '@/lib/forms/conditionalLogic';

export function useMultiStep(
  steps: FormStep[],
  formData: Record<string, Record<string, any>>,
  initialStep = 0
) {
  const [currentStep, setCurrentStep] = useState(initialStep);

  const context: EvaluationContext = { formData, currentStep };
  const visibleSteps = steps.filter(
    (step, index) => index === 0 || shouldShowStep(step, context)
  );

  const currentStepData = visibleSteps[currentStep];
  const isFirstStep = currentStep === 0;
  const isLastStep = currentStep === visibleSteps.length - 1;

  const goNext = () => {
    if (!isLastStep) setCurrentStep(currentStep + 1);
  };

  const goPrevious = () => {
    if (!isFirstStep) setCurrentStep(currentStep - 1);
  };

  const goToStep = (index: number) => {
    if (index >= 0 && index < visibleSteps.length) setCurrentStep(index);
  };

  return {
    currentStep,
    visibleSteps,
    currentStepData,
    isFirstStep,
    isLastStep,
    goNext,
    goPrevious,
    goToStep,
  };
}
