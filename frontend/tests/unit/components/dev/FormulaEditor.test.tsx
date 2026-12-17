import { useState } from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FormulaEditor, hasFormulaEditor } from '@/components/dev/FormulaEditor';
import type { FormField, FormStep } from '@/lib/forms/types';

vi.mock('@/components/dev/LabeledSelect', () => ({
  LabeledSelect: ({
    id,
    label,
    value,
    options,
    onChange,
  }: {
    id: string;
    label: string;
    value: string;
    options: Array<{ value: string; label: string }>;
    onChange: (value: string) => void;
  }) => (
    <div>
      <label htmlFor={id}>{label}</label>
      <select id={id} value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">Select</option>
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  ),
}));

const baseSteps: FormStep[] = [
  {
    id: 'dicing',
    title: 'Dicing',
    fields: [
      { id: 'x_index', type: 'unit', label: 'X index' },
      { id: 'street', type: 'unit', label: 'Street width' },
      { id: 'count', type: 'number', label: 'Count' },
      { id: 'notes', type: 'text', label: 'Notes' },
      { id: 'final_x', type: 'number', label: 'Final X' },
    ],
  },
];

function Harness({
  initialField,
  steps = baseSteps,
  onChange,
}: {
  initialField: FormField;
  steps?: FormStep[];
  onChange?: (field: FormField) => void;
}) {
  const [field, setField] = useState(initialField);
  return (
    <FormulaEditor
      field={field}
      allSteps={steps}
      currentStepId="dicing"
      onUpdate={(next) => {
        setField(next);
        onChange?.(next);
      }}
    />
  );
}

describe('hasFormulaEditor', () => {
  it('allows only top-level number and unit fields', () => {
    expect(hasFormulaEditor({ type: 'number' })).toBe(true);
    expect(hasFormulaEditor({ type: 'unit' }, false)).toBe(true);
    expect(hasFormulaEditor({ type: 'number' }, true)).toBe(false);
    expect(hasFormulaEditor({ type: 'text' })).toBe(false);
  });
});

describe('FormulaEditor', () => {
  it('shows empty state and lets user add and remove a formula', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Harness initialField={{ id: 'final_x', type: 'number', label: 'Final X' }} onChange={onChange} />);

    expect(screen.getByText(/No formula set/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Add formula' }));
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ calculate: { formula: '', dependencies: [] } })
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Formula is empty');

    await user.click(screen.getByRole('button', { name: 'Remove formula' }));
    const last = onChange.mock.calls[onChange.mock.calls.length - 1][0] as FormField;
    expect(last.calculate).toBeUndefined();
    expect(screen.getByText(/No formula set/i)).toBeInTheDocument();
  });

  it('inserts fields, operators, and functions and syncs dependencies', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const rafSpy = vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      cb(0);
      return 1;
    });

    render(
      <Harness
        initialField={{ id: 'final_x', type: 'number', label: 'Final X', calculate: { formula: '', dependencies: [] } }}
        onChange={onChange}
      />
    );

    const picker = screen.getByLabelText('Insert field');
    await user.selectOptions(picker, 'dicing.x_index');
    await user.click(screen.getByRole('button', { name: 'Insert minus' }));
    await user.selectOptions(picker, 'dicing.street');

    expect(screen.getByLabelText('Formula')).toHaveValue('dicing.x_index - dicing.street');
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        calculate: { formula: 'dicing.x_index - dicing.street', dependencies: ['dicing.x_index', 'dicing.street'] },
      })
    );

    await user.selectOptions(picker, '');
    await user.clear(screen.getByLabelText('Formula'));
    const formulaInput = screen.getByLabelText<HTMLInputElement>('Formula');
    vi.spyOn(formulaInput, 'selectionStart', 'get').mockReturnValueOnce(null);
    vi.spyOn(formulaInput, 'selectionEnd', 'get').mockReturnValueOnce(null);
    await user.click(screen.getByRole('button', { name: 'Insert round function' }));
    expect(formulaInput).toHaveValue('round()');

    rafSpy.mockRestore();
  });

  it('shows inline tester for valid formulas including unit note, division by zero, and constants', async () => {
    const user = userEvent.setup();
    render(
      <Harness
        initialField={{
          id: 'final_x',
          type: 'number',
          label: 'Final X',
          calculate: { formula: 'dicing.x_index / dicing.count', dependencies: ['dicing.x_index', 'dicing.count'] },
        }}
      />
    );

    expect(screen.getByText(/convert to their base unit/i)).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(/Enter a sample number/i);

    const xInput = screen.getByLabelText(/X index/i);
    const countInput = screen.getByLabelText(/Count/i);
    await user.type(xInput, '100');
    await user.type(countInput, '4');
    expect(screen.getByRole('status')).toHaveTextContent('Result: 25');

    await user.clear(countInput);
    await user.type(countInput, '0');
    expect(screen.getByRole('alert')).toHaveTextContent(/division by zero/i);

    const formulaInput = screen.getByLabelText<HTMLInputElement>('Formula');
    fireEvent.change(formulaInput, { target: { value: 'max(2, 9)' } });
    expect(screen.getByRole('status')).toHaveTextContent('Result: 9');
  });

  it('shows empty numeric fields notice when none exist and handles result unit for unit fields', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const onlySelf: FormStep[] = [{ id: 'dicing', title: 'Dicing', fields: [{ id: 'final_x', type: 'unit', label: 'Final X' }] }];

    render(
      <Harness
        steps={onlySelf}
        initialField={{
          id: 'final_x',
          type: 'unit',
          label: 'Final X',
          units: [
            { label: 'Microns', value: 'um' },
            { label: 'Millimeters', value: 'mm' },
          ],
          calculate: { formula: 'build.ext.val', dependencies: ['build.ext.val'] },
        }}
        onChange={onChange}
      />
    );

    expect(screen.getByText(/No other numeric or unit fields exist/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/build\.ext\.val/i)).toBeInTheDocument();

    const unitSelect = screen.getByLabelText('Result unit');
    expect(unitSelect).toHaveValue('um');
    await user.selectOptions(unitSelect, 'mm');
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({
        calculate: expect.objectContaining({ unit: 'mm' }),
      })
    );
  });

  it('omits result unit selector for a unit field with no units configured', () => {
    render(
      <Harness
        initialField={{
          id: 'final_x',
          type: 'unit',
          label: 'Final X',
          calculate: { formula: '1 + 1', dependencies: [] },
        }}
      />
    );
    expect(screen.queryByLabelText('Result unit')).not.toBeInTheDocument();
  });
});
