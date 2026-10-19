import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { UnitSelect } from '@/components/forms/UnitSelect';
import type { UnitOption } from '@/lib/forms/types';

const units: UnitOption[] = [
  { label: 'Microns', value: 'um' },
  { label: 'Millimeters', value: 'mm' },
];

describe('UnitSelect', () => {
  it('lists every configured unit', async () => {
    const user = userEvent.setup();
    render(<UnitSelect units={units} value="um" onChange={vi.fn()} />);

    await user.click(screen.getByRole('combobox'));

    expect(screen.getByText('Microns')).toBeInTheDocument();
    expect(screen.getByText('Millimeters')).toBeInTheDocument();
  });

  it('calls onChange when a unit is selected', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<UnitSelect units={units} value="um" onChange={onChange} />);

    await user.click(screen.getByRole('combobox'));
    await user.click(screen.getByText('Millimeters'));

    expect(onChange).toHaveBeenCalledWith('mm');
  });

  it('disables the trigger when disabled is set', () => {
    render(<UnitSelect units={units} value="um" onChange={vi.fn()} disabled />);

    expect(screen.getByRole('combobox')).toBeDisabled();
  });

  it('uses the given label as the accessible name', () => {
    render(<UnitSelect units={units} value="um" onChange={vi.fn()} label="Width unit" />);

    expect(screen.getByRole('combobox', { name: 'Width unit' })).toBeInTheDocument();
  });
});
