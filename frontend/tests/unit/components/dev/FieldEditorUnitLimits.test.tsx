import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FieldEditorValidation } from '@/components/dev/FieldEditorValidation';
import { FieldEditorOptions } from '@/components/dev/FieldEditorOptions';
import type { FormField } from '@/lib/forms/types';

const units = [
  { label: 'Microns', value: 'um', conversionFactor: 1 },
  { label: 'Mils', value: 'mil', conversionFactor: 25.4 },
];
const street = (validation: FormField['validation'] = {}): FormField => ({
  id: 'street',
  type: 'unit',
  label: 'Street width',
  units,
  validation,
});

describe('FieldEditorValidation unit limits', () => {
  it('stores a min with the first listed unit when no unit was picked', () => {
    const onUpdate = vi.fn();
    render(<FieldEditorValidation field={street()} onUpdate={onUpdate} />);

    fireEvent.change(screen.getByLabelText('Min'), { target: { value: '45' } });

    expect(onUpdate).toHaveBeenLastCalledWith(
      expect.objectContaining({ validation: { min: 45, minUnit: 'um' } })
    );
  });

  it('keeps the picked unit when the max changes', () => {
    const onUpdate = vi.fn();
    render(<FieldEditorValidation field={street({ maxUnit: 'mil' })} onUpdate={onUpdate} />);

    fireEvent.change(screen.getByLabelText('Max'), { target: { value: '2' } });

    expect(onUpdate).toHaveBeenLastCalledWith(
      expect.objectContaining({ validation: { max: 2, maxUnit: 'mil' } })
    );
  });

  it('picks the unit of each limit from the field units', async () => {
    const user = userEvent.setup();
    const onUpdate = vi.fn();
    render(<FieldEditorValidation field={street({ min: 45, max: 100 })} onUpdate={onUpdate} />);

    await user.click(screen.getByRole('combobox', { name: 'Min unit' }));
    await user.click(screen.getByRole('option', { name: 'Mils' }));
    expect(onUpdate).toHaveBeenLastCalledWith(
      expect.objectContaining({ validation: expect.objectContaining({ minUnit: 'mil' }) })
    );

    await user.click(screen.getByRole('combobox', { name: 'Max unit' }));
    await user.click(screen.getByRole('option', { name: 'Mils' }));
    expect(onUpdate).toHaveBeenLastCalledWith(
      expect.objectContaining({ validation: expect.objectContaining({ maxUnit: 'mil' }) })
    );
  });

  it('shows the limit unit in the default messages', () => {
    render(<FieldEditorValidation field={street({ min: 45, minUnit: 'um', max: 2, maxUnit: 'mil' })} onUpdate={vi.fn()} />);

    expect(screen.getByLabelText('Min error message')).toHaveAttribute('placeholder', 'Value must be at least 45 um');
    expect(screen.getByLabelText('Max error message')).toHaveAttribute('placeholder', 'Value must be at most 2 mil');
  });

  it('handles a unit field with no units yet', () => {
    const onUpdate = vi.fn();
    render(<FieldEditorValidation field={{ id: 'u', type: 'unit', label: 'U' }} onUpdate={onUpdate} />);

    fireEvent.change(screen.getByLabelText('Min'), { target: { value: '1' } });

    expect(onUpdate).toHaveBeenLastCalledWith(expect.objectContaining({ validation: { min: 1, minUnit: undefined } }));
  });

  it('shows no unit pickers for a plain number field', () => {
    render(<FieldEditorValidation field={{ id: 'n', type: 'number', label: 'N' }} onUpdate={vi.fn()} />);

    expect(screen.getByLabelText('Min')).toBeInTheDocument();
    expect(screen.queryByRole('combobox', { name: 'Min unit' })).not.toBeInTheDocument();
  });
});

describe('FieldEditorOptions unit families', () => {
  it('warns when the units measure different things', () => {
    const field: FormField = { ...street(), units: [...units, { label: 'Grams', value: 'g', conversionFactor: 1 }] };

    render(<FieldEditorOptions field={field} onUpdate={vi.fn()} />);

    expect(screen.getByRole('alert')).toHaveTextContent(
      'These units mix length and mass. All units of a field must measure the same thing.'
    );
  });

  it('shows no warning for units of one family', () => {
    render(<FieldEditorOptions field={street()} onUpdate={vi.fn()} />);

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
