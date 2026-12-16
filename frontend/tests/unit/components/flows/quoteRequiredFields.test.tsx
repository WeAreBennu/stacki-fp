import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { FlowPageView } from '@/components/flows/FlowPageView';
import { sharedStart } from '@/lib/flows/modules/sharedStart';
import { sharedEnding } from '@/lib/flows/modules/sharedEnding';
import type { FlowPage } from '@/lib/flows/pages';
import type { Section } from '@/lib/flows/types';
import type { FormStep } from '@/lib/forms/types';
import { answersWith } from '../../lib/flows/fixtures';

const makePage = (steps: FormStep[]): FlowPage => {
  const section: Section = {
    path: 'start',
    title: 'Start',
    module: 'shared-start',
    steps,
    scope: { start: {}, furnished: {}, waferPrep: null },
  };
  return { key: 'start', title: 'Start', group: 'start', sections: [section] };
};

const baseProps = {
  formId: 'build-sheet',
  answers: answersWith({}),
  onChange: vi.fn(),
  saveDraft: { save: vi.fn(), saving: false },
  onDone: vi.fn(),
  isLast: false,
  submitting: false,
  showErrors: false,
};

describe('Issue #263: required fields for quote vs final build', () => {
  it('explains what required asterisks mean when a page has visible required fields', () => {
    const page = makePage([
      {
        id: 'order',
        title: 'Order',
        fields: [{ id: 'payment_method', type: 'text', label: 'How will you pay?', validation: { required: true } }],
      },
    ]);
    render(<FlowPageView {...baseProps} page={page} />);
    expect(screen.getByText(/required for final build/i)).toBeInTheDocument();
  });

  it('omits the required-fields legend when all visible fields on the page are optional', () => {
    const page = makePage([
      {
        id: 'notes',
        title: 'Notes',
        fields: [{ id: 'note', type: 'text', label: 'Note', validation: { required: false } }],
      },
    ]);
    render(<FlowPageView {...baseProps} page={page} />);
    expect(screen.queryByText(/required for final build/i)).not.toBeInTheDocument();
  });

  it('marks final-build-only PO number and carrier account numbers as optional for quote submissions', () => {
    const order = sharedStart.steps.find((s) => s.id === 'order')!;
    const po = order.fields.find((f) => f.id === 'po_number')!;
    expect(po.validation?.required).toBe(false);
    expect(po.helpText).toMatch(/optional for quotes/i);

    const shipping = sharedEnding.steps.find((s) => s.id === 'shipping')!;
    const acct = shipping.fields.find((f) => f.id === 'account_number')!;
    expect(acct.validation?.required).toBe(false);

    const splits = shipping.fields.find((f) => f.id === 'ship_splits')!;
    const splitAcct = splits.children!.find((c) => c.id === 'split_account_number')!;
    expect(splitAcct.validation?.required).toBe(false);
  });
});
