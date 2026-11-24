import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'vitest-axe';
import { FlowPageView } from '@/components/flows/FlowPageView';
import type { FlowPage } from '@/lib/flows/pages';
import type { FlowAnswers } from '@/lib/flows/types';
import type { FieldRule } from '@/lib/forms/ruleTypes';
import { answersWith } from '../../lib/flows/fixtures';

const units = [{ label: 'um', value: 'um' }];
const warn: FieldRule = {
  id: 'thin', field: 'thickness', operator: 'lte', right: { value: 305, unit: 'um' }, severity: 'warning',
  message: 'Thick die may need back grinding.', action: { kind: 'addService', service: 'waferPrep', label: 'Add back grinding' },
};
const block: FieldRule = { ...warn, id: 'max', operator: 'lte', right: { value: 1000, unit: 'um' }, severity: 'error', message: 'Too thick.', action: undefined };

const page = (rules: FieldRule[]): FlowPage => ({
  key: 'build:b1:dieInfo', title: 'Standard 1', group: 'services',
  sections: [{
    path: 'build:b1:dieInfo', title: 'Die', module: 'm', scope: { start: {}, furnished: {}, waferPrep: null },
    steps: [{ id: 'die', title: 'Die', fields: [{ id: 'thickness', type: 'unit', label: 'Die thickness', units }], rules }],
  }],
});

const answers = (value: number): FlowAnswers => answersWith({
  builds: [{ id: 'b1', type: 'standard', name: 'Standard 1', dieArrival: 'tape', modules: { dieInfo: { die: { thickness: { value, unit: 'um' } } } } }],
});

const props = { formId: 'f', onChange: vi.fn(), saveDraft: { save: vi.fn(), saving: false }, isLast: false, submitting: false, showErrors: false };

describe('FlowPageView rules', () => {
  it('shows a warning under its field, tied to the input, and does not block Next', async () => {
    const onDone = vi.fn();
    const onRuleAction = vi.fn();
    const { container } = render(
      <FlowPageView {...props} onDone={onDone} onRuleAction={onRuleAction} page={page([warn])} answers={answers(400)} />,
    );
    const input = screen.getByRole('spinbutton', { name: 'Die thickness value' });
    expect(input).toHaveAccessibleDescription(/Warning: Thick die may need back grinding\./);
    expect(input).toHaveAttribute('aria-invalid', 'false');
    await userEvent.click(screen.getByRole('button', { name: 'Add back grinding' }));
    expect(onRuleAction).toHaveBeenCalledWith(warn.action);
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(onDone).toHaveBeenCalled();
    expect((await axe(container)).violations).toEqual([]);
  });

  it('lets Next move on past a rule error, and flags the page after a submit attempt', async () => {
    const onDone = vi.fn();
    const { rerender } = render(<FlowPageView {...props} onDone={onDone} page={page([block])} answers={answers(2000)} />);
    expect(screen.getByRole('spinbutton', { name: 'Die thickness value' })).toHaveAttribute('aria-invalid', 'true');
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(onDone).toHaveBeenCalled();
    expect(screen.queryByText('Some fields on this page need attention.')).not.toBeInTheDocument();
    rerender(<FlowPageView {...props} showErrors onDone={onDone} page={page([block])} answers={answers(2000)} />);
    expect(screen.getByText('Some fields on this page need attention.')).toBeInTheDocument();
  });

  it('marks a review flag invalid without the attention alert, even after a submit attempt', () => {
    const review = { ...block, severity: 'review' as const, message: 'QP will check this.' };
    render(<FlowPageView {...props} showErrors onDone={vi.fn()} page={page([review])} answers={answers(2000)} />);
    const input = screen.getByRole('spinbutton', { name: 'Die thickness value' });
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription(/Needs QP review: QP will check this\./);
    expect(screen.queryByText('Some fields on this page need attention.')).not.toBeInTheDocument();
  });

  it('shows nothing when the rules hold', () => {
    render(<FlowPageView {...props} onDone={vi.fn()} page={page([warn, block])} answers={answers(100)} />);
    expect(screen.queryByText('Too thick.')).not.toBeInTheDocument();
    expect(screen.getByRole('spinbutton', { name: 'Die thickness value' })).not.toHaveAttribute('aria-describedby');
  });
});
