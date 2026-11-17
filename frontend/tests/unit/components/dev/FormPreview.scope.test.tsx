// The preview hands StepFields the same context shape as the build sheet
// runner: formData, step index, form id and a well-formed flow scope.
import { describe, it, expect, vi } from 'vitest';
import { render } from '@testing-library/react';
import { FormPreview } from '@/components/dev/FormPreview';
import { emptyAnswers } from '@/lib/flows/answers';
import { buildScope } from '@/lib/flows/scope';
import type { EvaluationContext } from '@/lib/forms/types';

const contexts: EvaluationContext[] = [];

vi.mock('@/components/forms/StepFields', () => ({
  StepFields: ({ context }: { context: EvaluationContext }) => {
    contexts.push(context);
    return null;
  },
}));

describe('FormPreview scope', () => {
  it('gives every step the scope of an empty build sheet', () => {
    render(
      <FormPreview
        formId="m1"
        steps={[
          { id: 'a', title: 'A', fields: [] },
          { id: 'b', title: 'B', fields: [] },
        ]}
      />,
    );

    expect(contexts.map((c) => c.currentStep)).toEqual([0, 1]);
    for (const context of contexts) {
      expect(context).toMatchObject({ formData: {}, formId: 'm1' });
      expect(context.scope).toEqual(buildScope(emptyAnswers()));
    }
  });
});
