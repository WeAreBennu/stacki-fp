import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DateField, formatDateField } from '@/components/ui/DateField';

describe('DateField', () => {
  it('formats a stored date as mm / dd / yyyy', () => {
    expect(formatDateField('2026-10-30')).toBe('10 / 30 / 2026');
    expect(formatDateField('')).toBe('');
    expect(formatDateField('not-a-date')).toBe('');
  });

  it('opens the portal calendar and stores the chosen day', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<DateField id="due" value="" onChange={onChange} />);

    expect(screen.getByRole('button', { name: /mm \/ dd \/ yyyy/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /mm \/ dd \/ yyyy/i }));

    const today = new Date();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = screen.getByRole('gridcell', { name: '15' }).querySelector('button') as HTMLButtonElement;
    await user.click(day);
    expect(onChange).toHaveBeenCalledWith(`${today.getFullYear()}-${month}-15`);
    expect(screen.queryByRole('grid')).not.toBeInTheDocument();
  });

  it('clears a stored date', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<DateField id="from" value="2026-10-30" onChange={onChange} />);

    await user.click(screen.getByRole('button', { name: /10 \/ 30 \/ 2026/i }));
    await user.click(screen.getByRole('button', { name: 'Clear' }));
    expect(onChange).toHaveBeenCalledWith('');
  });

  it('does not open while disabled', async () => {
    const user = userEvent.setup();
    render(<DateField id="due" value="" onChange={vi.fn()} disabled className="bg-muted" />);
    const trigger = screen.getByRole('button', { name: /mm \/ dd \/ yyyy/i });
    expect(trigger).toBeDisabled();
    expect(trigger).toHaveClass('bg-muted');
    await user.click(trigger);
    expect(screen.queryByRole('grid')).not.toBeInTheDocument();
  });
});
