import { describe, it, expect } from 'vitest';
import { waferPrep } from '@/lib/flows/modules/waferPrep';
import { evaluateStepRules } from '@/lib/forms/rules';
import { buildScope } from '@/lib/flows/scope';
import { answersWith } from './fixtures';

const waferStep = waferPrep.steps.find((s) => s.id === 'wafer')!;

describe('Issue #228: premium wafers must arrive by 8am notice', () => {
  it('shows a non-blocking warning in Wafer Prep when Premium delivery is selected', () => {
    const answers = answersWith({
      services: { waferPrep: true },
      start: { delivery: { delivery_speed: 'premium' } },
    });
    const results = evaluateStepRules(waferStep, {
      formData: {},
      currentStep: 0,
      scope: buildScope(answers),
    });

    expect(results).toEqual([
      expect.objectContaining({
        ruleId: 'premium_wafer_arrival',
        severity: 'warning',
        message: expect.stringMatching(/8:00 AM PT/i),
      }),
    ]);
  });

  it.each(['standard', 'expedite', undefined])(
    'does not show the 8am warning when delivery speed is %s',
    (speed) => {
      const answers = answersWith({
        services: { waferPrep: true },
        start: speed ? { delivery: { delivery_speed: speed } } : {},
      });
      const results = evaluateStepRules(waferStep, {
        formData: {},
        currentStep: 0,
        scope: buildScope(answers),
      });

      expect(results.filter((r) => r.ruleId === 'premium_wafer_arrival')).toEqual([]);
    },
  );
});
