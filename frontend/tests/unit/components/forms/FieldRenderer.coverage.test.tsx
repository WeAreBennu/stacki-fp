import { describe, it, expect, vi } from 'vitest';
import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

vi.mock('@/components/forms/FileUploadField', () => ({
  FileUploadField: ({ formId }: { formId?: string }) => <p>File upload for {formId}</p>,
}));

import { FieldRenderer } from '@/components/forms/FieldRenderer';
import type { EvaluationContext, FormField } from '@/lib/forms/types';

const context: EvaluationContext = { formData: {}, currentStep: 0, formId: 'form-1' };

function Harness({ field, initial, ctx = context }: { field: FormField; initial?: unknown; ctx?: EvaluationContext }) {
  const [value, setValue] = useState<unknown>(initial);
  return (
    <>
      <FieldRenderer field={field} value={value} onChange={setValue} context={ctx} />
      <pre data-testid="value">{JSON.stringify(value ?? null)}</pre>
    </>
  );
}

const stored = () => JSON.parse(screen.getByTestId('value').textContent || 'null');

describe('FieldRenderer inputs', () => {
  it('stores a typed number as a number and a cleared one as null', async () => {
    render(<Harness field={{ id: 'qty', type: 'number', label: 'Qty', helpText: 'Whole units' }} />);
    expect(screen.getByText('Whole units')).toBeInTheDocument();
    await userEvent.type(screen.getByRole('spinbutton', { name: 'Qty' }), '7');
    expect(stored()).toBe(7);
    await userEvent.clear(screen.getByRole('spinbutton', { name: 'Qty' }));
    expect(stored()).toBeNull();
  });

  it('edits a date from the calendar', async () => {
    const user = userEvent.setup();
    render(<Harness field={{ id: 'due', type: 'date', label: 'Due' }} />);
    await user.click(screen.getByLabelText('Due'));
    const day = screen.getByRole('gridcell', { name: '20' }).querySelector('button') as HTMLButtonElement;
    await user.click(day);
    const today = new Date();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    expect(stored()).toBe(`${today.getFullYear()}-${month}-20`);
    expect(screen.getByLabelText('Due')).toHaveTextContent(`${month} / 20 / ${today.getFullYear()}`);
  });

  it('edits a text area', async () => {
    render(<Harness field={{ id: 'notes', type: 'textarea', label: 'Notes', placeholder: 'Anything else' }} />);
    await userEvent.type(screen.getByRole('textbox', { name: 'Notes' }), 'Hi');
    expect(stored()).toBe('Hi');
  });

  it('picks an option from a select with the default placeholder', async () => {
    const field: FormField = {
      id: 'pkg',
      type: 'select',
      label: 'Package',
      options: [
        { value: 'qfn', label: 'QFN' },
        { value: 'bga', label: 'BGA' },
      ],
    };
    render(<Harness field={field} />);
    expect(screen.getByRole('combobox', { name: 'Package' })).toHaveTextContent('Choose...');
    await userEvent.click(screen.getByRole('combobox', { name: 'Package' }));
    await userEvent.click(await screen.findByRole('option', { name: 'BGA' }));
    expect(stored()).toBe('bga');
  });

  it('shows a select placeholder of its own', () => {
    render(<Harness field={{ id: 'p', type: 'select', label: 'Pick', placeholder: 'Choose one' }} />);
    expect(screen.getByRole('combobox', { name: 'Pick' })).toHaveTextContent('Choose one');
  });

  it('checks and unchecks options of a checkbox group, with help text in the fieldset', async () => {
    const field: FormField = {
      id: 'svc',
      type: 'checkbox',
      label: 'Services',
      helpText: 'Pick any',
      options: [
        { value: 'a', label: 'Dicing' },
        { value: 'b', label: 'Assembly' },
      ],
    };
    render(<Harness field={field} initial="not a list" />);
    expect(screen.getByText('Pick any')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('checkbox', { name: 'Dicing' }));
    await userEvent.click(screen.getByRole('checkbox', { name: 'Assembly' }));
    expect(stored()).toEqual(['a', 'b']);
    await userEvent.click(screen.getByRole('checkbox', { name: 'Dicing' }));
    expect(stored()).toEqual(['b']);
  });

  it('hands a file field to the upload component with the form id', () => {
    render(<Harness field={{ id: 'doc', type: 'file', label: 'Drawing' }} />);
    expect(screen.getByText('File upload for form-1')).toBeInTheDocument();
  });

  it('says so for an unsupported field type', () => {
    render(<Harness field={{ id: 'x', type: 'mystery', label: 'X' } as unknown as FormField} />);
    expect(screen.getByText('Unsupported field type: mystery')).toBeInTheDocument();
  });
});

describe('FieldRenderer calculated fields', () => {
  const total: FormField = {
    id: 'total',
    type: 'number',
    label: 'Total',
    calculate: { formula: 's.a * 2', dependencies: ['s.a'] },
  };

  it('greys out a calculated text field', () => {
    const label: FormField = {
      id: 'label', type: 'text', label: 'Label',
      calculate: { formula: 's.a * 2', dependencies: ['s.a'] },
    };
    render(<Harness field={label} ctx={{ formData: { s: { a: 4 } }, currentStep: 0 }} />);
    expect(screen.getByRole('textbox', { name: 'Label' })).toBeDisabled();
    expect(screen.getByRole('textbox', { name: 'Label' })).toHaveClass('bg-muted');
  });

  it('greys out a calculated date field', () => {
    const due: FormField = {
      id: 'due', type: 'date', label: 'Due',
      calculate: { formula: 's.a * 2', dependencies: ['s.a'] },
    };
    render(<Harness field={due} ctx={{ formData: { s: { a: 4 } }, currentStep: 0 }} />);
    expect(screen.getByLabelText('Due')).toBeDisabled();
    expect(screen.getByLabelText('Due')).toHaveClass('bg-muted');
  });

  it('shows and stores the calculated value in a read-only input', () => {
    render(<Harness field={total} ctx={{ formData: { s: { a: 4 } }, currentStep: 0 }} />);
    expect(screen.getByRole('spinbutton', { name: 'Total' })).toHaveValue(8);
    expect(screen.getByRole('spinbutton', { name: 'Total' })).toBeDisabled();
    expect(stored()).toBe(8);
  });

  it('computes from unit fields and shows a unit result in the chosen unit', () => {
    const finalDie: FormField = {
      id: 'final_die',
      type: 'unit',
      label: 'Final die',
      units: [
        { label: 'Microns', value: 'um', conversionFactor: 1 },
        { label: 'Millimeters', value: 'mm', conversionFactor: 1000 },
      ],
      calculate: { formula: 's.x - s.street', dependencies: ['s.x', 's.street'], unit: 'mm' },
    };
    const data = { s: { x: { value: 5, unit: 'mm' }, street: { value: 50, unit: 'um' } } };

    render(<Harness field={finalDie} ctx={{ formData: data, currentStep: 0 }} />);

    expect(screen.getByRole('spinbutton', { name: 'Final die value' })).toHaveValue(4.95);
    expect(stored()).toEqual({ value: 4.95, unit: 'mm' });
  });

  it('leaves the value alone while a dependency is missing', () => {
    render(<Harness field={total} initial={3} />);
    expect(screen.getByRole('spinbutton', { name: 'Total' })).toHaveValue(null);
    expect(stored()).toBe(3);
  });
});
