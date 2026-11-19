import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AccountDetailsFields } from '@/components/account/AccountDetailsFields';
import { EMPTY_ACCOUNT_VALUES } from '@/lib/users/accountForm';

describe('AccountDetailsFields', () => {
  it('renders a labelled input per field, with the required ones marked', () => {
    render(<AccountDetailsFields values={EMPTY_ACCOUNT_VALUES} errors={{}} onChange={vi.fn()} />);
    for (const name of [/first name/i, /last name/i, /company/i]) {
      expect(screen.getByRole('textbox', { name })).toBeRequired();
    }
    expect(screen.getByRole('textbox', { name: /job title/i })).not.toBeRequired();
    expect(screen.getByRole('textbox', { name: /first name/i })).toHaveAttribute('autocomplete', 'given-name');
  });

  it('shows a field error tied to its input', () => {
    render(<AccountDetailsFields values={EMPTY_ACCOUNT_VALUES} errors={{ last_name: 'Last name is required' }} onChange={vi.fn()} />);
    const last = screen.getByRole('textbox', { name: /last name/i });
    expect(last).toHaveAttribute('aria-invalid', 'true');
    expect(last).toHaveAccessibleDescription('Last name is required');
  });

  it('reports each edit with the field name', async () => {
    const onChange = vi.fn();
    render(<AccountDetailsFields values={EMPTY_ACCOUNT_VALUES} errors={{}} onChange={onChange} />);
    await userEvent.type(screen.getByRole('textbox', { name: /job title/i }), 'E');
    expect(onChange).toHaveBeenCalledWith('job_title', 'E');
  });
});
