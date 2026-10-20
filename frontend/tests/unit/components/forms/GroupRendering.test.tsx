import { describe, it, expect, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'vitest-axe';

import { FormRenderer } from '@/components/forms/FormRenderer';
import { FormStep } from '@/components/forms/FormStep';
import type { EvaluationContext, FormSchema, FormStep as FormStepType } from '@/lib/forms/types';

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

const schema = {
  id: 'form-1',
  name: 'Build sheet',
  slug: 'build-sheet',
  version: 1,
  steps: [wafers],
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
  created_by: 'u1',
} as unknown as FormSchema;

const context: EvaluationContext = { formData: {}, currentStep: 0 };

describe('group rendering through FormRenderer', () => {
  it('shows the group with its restored rows from a draft', () => {
    const draft = {
      id: 'd1',
      form_id: 'form-1',
      user_id: 'u1',
      current_step: 0,
      completed_steps: [],
      data: { wafers: { rows: [{ lot: 'A' }, { lot: 'B' }] } },
      created_at: '',
      updated_at: '',
      last_saved_at: '',
    };
    render(<FormRenderer schema={schema} draft={draft as any} onSave={vi.fn()} onSubmit={vi.fn()} autoSaveInterval={0} />);
    expect(screen.getByRole('group', { name: 'Wafer rows 1 of 2' })).toBeInTheDocument();
    expect(screen.getAllByRole('textbox', { name: /^Lot/ })[0]).toHaveValue('A');
    expect(screen.getAllByRole('textbox', { name: /^Lot/ })[1]).toHaveValue('B');
    expect(screen.getByRole('button', { name: 'Add another' })).toBeEnabled();
  });

  it('adds a row from the form and lets the user type into it', async () => {
    render(<FormRenderer schema={schema} onSave={vi.fn()} onSubmit={vi.fn()} autoSaveInterval={0} />);
    await userEvent.click(screen.getByRole('button', { name: 'Add another' }));
    const second = screen.getByRole('group', { name: 'Wafer rows 2 of 2' });
    expect(within(second).getByRole('textbox', { name: /^Lot/ })).toHaveFocus();
  });
});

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
