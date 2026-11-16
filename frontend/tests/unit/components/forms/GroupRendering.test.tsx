import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'vitest-axe';

import { FormStep } from '@/components/forms/FormStep';
import type { EvaluationContext, FormStep as FormStepType } from '@/lib/forms/types';

const wafers: FormStepType = {
  id: 'wafers',
  title: 'Wafers',
  fields: [
    {
      id: 'rows',
      type: 'group',
      label: 'Wafer rows',
      minRows: 1,
      maxRows: 3,
      rowToggles: [{ id: 'nolot', label: 'Waive wafer ID', childId: 'wafer', mode: 'waive' }],
      children: [
        { id: 'lot', type: 'text', label: 'Lot', validation: { required: true } },
        { id: 'wafer', type: 'text', label: 'Wafer ID' },
      ],
    } as any,
  ],
};

const context: EvaluationContext = { formData: {}, currentStep: 0 };

describe('group rendering through FormStep', () => {
  const stepProps = (overrides: Partial<Parameters<typeof FormStep>[0]> = {}) => ({
    step: wafers,
    stepData: {},
    errors: {},
    onFieldChange: vi.fn(),
    context,
    ...overrides,
  });

  it('shows row and count errors next to the matching inputs', () => {
    render(
      <FormStep
        {...stepProps({
          stepData: { rows: [{ lot: '' }] },
          errors: { rows: 'Wafer rows needs at least 2 rows', 'rows[0].lot': 'Lot is required' },
        })}
      />
    );
    expect(screen.getByText('Wafer rows needs at least 2 rows')).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: /^Lot/ })).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText('Lot is required')).toBeInTheDocument();
  });

  it('records the waive toggle in the step data under the toggle key', async () => {
    const onFieldChange = vi.fn();
    render(<FormStep {...stepProps({ stepData: { rows: [{ lot: 'A', wafer: 'W' }] }, onFieldChange })} />);
    await userEvent.click(screen.getByRole('checkbox', { name: 'Waive wafer ID' }));
    expect(onFieldChange).toHaveBeenCalledWith('rows__toggles', { nolot: true });
  });

  it('hides the waived child when the stored toggle state says so', () => {
    render(<FormStep {...stepProps({ stepData: { rows: [{ lot: 'A' }], rows__toggles: { nolot: true } } })} />);
    expect(screen.queryByRole('textbox', { name: /Wafer ID/ })).not.toBeInTheDocument();
  });
});

describe('group accessibility', () => {
  it('has no axe violations for a group with rows, toggles and an error', async () => {
    const { container } = render(
      <FormStep
        step={wafers}
        stepData={{ rows: [{ lot: '' }, { lot: 'B' }] }}
        errors={{ 'rows[0].lot': 'Lot is required' }}
        onFieldChange={vi.fn()}
        context={context}
      />
    );
    const results = await axe(container);
    expect(results.violations).toEqual([]);
  });
});
