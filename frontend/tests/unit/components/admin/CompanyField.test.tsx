// The company picker of the user dialogs (#198), with the options it loads.
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const { authFetch } = vi.hoisted(() => ({ authFetch: vi.fn() }));
vi.mock('@/lib/db/authFetch', () => ({ authFetch }));

import { CompanyField } from '@/components/admin/CompanyField';
import { withCurrent } from '@/components/admin/useCompanyOptions';

const ACME = { id: 'a', name: 'Acme', is_active: true };
const reply = (body: unknown, ok = true) => ({ ok, json: async () => body });
const field = (props: Partial<React.ComponentProps<typeof CompanyField>> = {}) =>
  render(<CompanyField id="company" value="" required={false} onChange={vi.fn()} {...props} />);

beforeEach(() => vi.clearAllMocks());

describe('CompanyField', () => {
  it('says it is loading, then offers the active companies', async () => {
    authFetch.mockResolvedValueOnce(reply([ACME]));
    field();
    expect(screen.getByLabelText(/^Company/)).toHaveAccessibleDescription('Loading companies...');
    expect(await screen.findByRole('option', { name: 'Acme' })).toBeInTheDocument();
    expect(authFetch).toHaveBeenCalledWith('/api/companies?active=true');
    expect(screen.getByLabelText(/^Company/)).not.toHaveAccessibleDescription();
  });

  it('says when the companies cannot be loaded, keeping the current one', async () => {
    authFetch.mockResolvedValueOnce(reply({}, false));
    field({ value: 'b', current: { id: 'b', name: 'Globex', slug: 'globex', is_active: true } });
    expect(await screen.findByText('Could not load the companies. Close and try again.')).toBeInTheDocument();
    expect(screen.getByLabelText(/^Company/)).toHaveValue('b');
  });

  it('reports a choice and ties an error to the select', async () => {
    authFetch.mockResolvedValueOnce(reply([ACME]));
    const onChange = vi.fn();
    field({ onChange, required: true, error: "Choose the client's company" });
    await userEvent.selectOptions(screen.getByLabelText(/^Company/), await screen.findByRole('option', { name: 'Acme' }));
    expect(onChange).toHaveBeenCalledWith('a');
    const select = screen.getByLabelText(/^Company/);
    expect(select).toBeRequired();
    expect(select).toHaveAttribute('aria-invalid', 'true');
    expect(select).toHaveAccessibleDescription("Choose the client's company");
    expect(screen.getByRole('option', { name: 'Choose a company' })).toHaveValue('');
  });
});

describe('withCurrent', () => {
  it('adds the current company only when the list lacks it', () => {
    const current = { id: 'a', name: 'Acme', slug: 'acme', is_active: true };
    expect(withCurrent([ACME], current)).toEqual([ACME]);
    expect(withCurrent([ACME], null)).toEqual([ACME]);
    expect(withCurrent([], { ...current, is_active: false })).toEqual([{ id: 'a', name: 'Acme', is_active: false }]);
  });
});
