import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { UnitConverter } from '@/components/forms/UnitConverter';
import type { FormField } from '@/lib/forms/types';

const field: FormField = {
  id: 'wafer_thickness',
  type: 'unit',
  label: 'Wafer Thickness',
  units: [
    { label: 'Microns', value: 'um', conversionFactor: 1 },
    { label: 'Mils', value: 'mil', conversionFactor: 25.4 },
  ],
};

describe('UnitConverter', () => {
  it('shows live conversions for the current value', () => {
    render(<UnitConverter field={field} value={{ value: 100, unit: 'um' }} onChange={vi.fn()} />);

    expect(screen.getByText('3.937 Mils')).toBeInTheDocument();
  });

  it('does not guess a unit when no value is set', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<UnitConverter field={field} value={undefined} onChange={onChange} />);

    expect(screen.getByRole('combobox')).toHaveTextContent('Unit');
    await user.type(screen.getByPlaceholderText('Value'), '5');

    expect(onChange).toHaveBeenLastCalledWith({ value: 5, unit: '' });
  });

  it('shows no conversions for a value until a unit is picked', () => {
    const { rerender } = render(<UnitConverter field={field} value={{ value: 100, unit: '' }} onChange={vi.fn()} />);

    expect(screen.queryByRole('status')).not.toBeInTheDocument();

    rerender(<UnitConverter field={field} value={{ value: 100, unit: 'um' }} onChange={vi.fn()} />);

    expect(screen.getAllByRole('listitem').map(li => li.textContent)).toEqual(['100 Microns', '3.937 Mils']);
  });

  it('reports the value change while keeping the current unit', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(<UnitConverter field={field} value={{ value: '', unit: 'mil' }} onChange={onChange} />);

    await user.type(screen.getByPlaceholderText('Value'), '5');

    expect(onChange).toHaveBeenLastCalledWith({ value: 5, unit: 'mil' });
  });

  it('reports the unit change while keeping the current value', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(<UnitConverter field={field} value={{ value: 100, unit: 'um' }} onChange={onChange} />);

    await user.click(screen.getByRole('combobox'));
    await user.click(screen.getByText('Mils'));

    expect(onChange).toHaveBeenCalledWith({ value: 100, unit: 'mil' });
  });

  it('handles a field with no units configured at all', () => {
    const noUnitsField: FormField = { id: 'x', type: 'unit', label: 'X' };

    render(<UnitConverter field={noUnitsField} value={undefined} onChange={vi.fn()} />);

    expect(screen.getByPlaceholderText('Value')).toBeInTheDocument();
  });

  it('reports an empty value when the input is cleared', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(<UnitConverter field={field} value={{ value: 5, unit: 'um' }} onChange={onChange} />);

    await user.clear(screen.getByPlaceholderText('Value'));

    expect(onChange).toHaveBeenLastCalledWith({ value: '', unit: 'um' });
  });

  it('marks the input invalid when there is an error', () => {
    render(
      <UnitConverter field={field} value={{ value: '', unit: 'um' }} onChange={vi.fn()} error="Required" />
    );

    expect(screen.getByPlaceholderText('Value')).toHaveAttribute('aria-invalid', 'true');
  });

  it('gives the number input and the unit dropdown accessible names', () => {
    render(<UnitConverter field={field} value={{ value: 100, unit: 'um' }} onChange={vi.fn()} />);

    expect(screen.getByRole('spinbutton', { name: 'Wafer Thickness value' })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Wafer Thickness unit' })).toBeInTheDocument();
  });
});
