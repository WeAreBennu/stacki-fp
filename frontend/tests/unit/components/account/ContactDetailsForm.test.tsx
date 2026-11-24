import { beforeEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const { authFetch } = vi.hoisted(() => ({ authFetch: vi.fn() }));
vi.mock('@/lib/db/authFetch', () => ({ authFetch }));

import { ContactDetailsForm } from '@/components/account/ContactDetailsForm';

const loaded = { phone: '+1 512 555 0100', secondary_contact_name: null, secondary_contact_email: null, secondary_contact_phone: null };
const reply = (body: unknown, ok = true) => ({ ok, json: async () => body });
const save = () => userEvent.click(screen.getByRole('button', { name: 'Save contact details' }));
const box = (name: RegExp) => screen.getByRole('textbox', { name });

async function renderLoaded(data: unknown = loaded) {
  authFetch.mockResolvedValueOnce(reply(data));
  render(<ContactDetailsForm />);
  await screen.findByRole('textbox', { name: /your phone/i });
}

describe('ContactDetailsForm', () => {
  beforeEach(() => vi.clearAllMocks());

  it('shows a loading message until the details arrive', () => {
    authFetch.mockReturnValueOnce(new Promise(() => {}));
    render(<ContactDetailsForm />);
    expect(screen.getByText('Loading your contact details...')).toBeInTheDocument();
  });

  it('says so when the details cannot be loaded', async () => {
    authFetch.mockResolvedValueOnce(reply({}, false));
    render(<ContactDetailsForm />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not load your contact details');
  });

  it('pre-fills the saved details, the secondary contact in its own group', async () => {
    await renderLoaded();
    expect(box(/your phone/i)).toHaveValue('+1 512 555 0100');
    expect(screen.getByRole('group', { name: 'Secondary contact (optional)' })).toBeInTheDocument();
    expect(box(/secondary contact name/i)).toHaveValue('');
  });

  it('saves the trimmed details through PUT /api/profile/contact and announces it', async () => {
    await renderLoaded();
    await userEvent.type(box(/secondary contact name/i), ' Grace Hopper ');
    await userEvent.type(box(/secondary contact email/i), 'grace@acme.example');
    authFetch.mockResolvedValueOnce(reply({}));
    await save();
    expect(await screen.findByRole('status')).toHaveTextContent('Your contact details are saved.');
    const [url, init] = authFetch.mock.calls[1];
    expect(url).toBe('/api/profile/contact');
    expect(init.method).toBe('PUT');
    expect(JSON.parse(init.body)).toEqual({ ...loaded, secondary_contact_name: 'Grace Hopper', secondary_contact_email: 'grace@acme.example' });
    expect(box(/secondary contact name/i)).toHaveValue('Grace Hopper');
  });

  it('shows field errors without sending when the details are invalid', async () => {
    await renderLoaded();
    await userEvent.type(box(/secondary contact name/i), 'Grace');
    await save();
    expect(screen.getByText('Enter the secondary contact email')).toBeInTheDocument();
    expect(authFetch).toHaveBeenCalledTimes(1);
  });

  it('shows the server\'s field errors', async () => {
    await renderLoaded();
    authFetch.mockResolvedValueOnce(reply({ details: { phone: 'Too long' } }, false));
    await save();
    expect(await screen.findByText('Too long')).toBeInTheDocument();
  });

  it('shows a general error when the save fails without details', async () => {
    await renderLoaded();
    authFetch.mockResolvedValueOnce(reply({}, false));
    await save();
    expect(await screen.findByRole('alert')).toHaveTextContent('Could not save your contact details. Try again.');
  });
});
