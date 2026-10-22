import { useState } from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FormFill } from '@/components/forms/FormFill';

const mockAuthFetch = vi.fn();
vi.mock('@/lib/db/authFetch', () => ({
  authFetch: (...args: unknown[]) => mockAuthFetch(...args),
}));

// Stand-in for MultiStepForm: shows which draft step it was resumed at and
// surfaces a rejected onSubmit the way the real component does.
vi.mock('@/components/forms/MultiStepForm', () => ({
  MultiStepForm: ({ schema, draft, onSubmit }: any) => {
    const [error, setError] = useState<string | null>(null);
    return (
      <div>
        <div>Rendering: {schema.name}</div>
        <div>{draft ? `Resumed at step ${draft.current_step}` : 'Fresh start'}</div>
        <button onClick={() => onSubmit({ s: {} }).catch((err: Error) => setError(err.message))}>Submit</button>
        {error && <div role="alert">{error}</div>}
      </div>
    );
  },
}));

const schema = {
  id: 'form-1',
  name: 'Intake Form',
  version: 1,
  steps: [{ id: 's', title: 'Step 1', fields: [] }],
  created_at: 't',
  updated_at: 't',
  created_by: 'u1',
};

function respond(routes: Record<string, unknown>) {
  mockAuthFetch.mockImplementation((url: string) => {
    if (!(url in routes)) throw new Error(`Unexpected authFetch call: ${url}`);
    return Promise.resolve(routes[url]);
  });
}

const schemaOk = { ok: true, json: async () => schema };
const noDraft = { ok: true, json: async () => ({ draft: null }) };

describe('FormFill (coverage)', () => {
  beforeEach(() => {
    mockAuthFetch.mockReset();
  });

  it('shows a generic load error for a non-404/403 failure', async () => {
    respond({ '/api/forms/form-1': { ok: false, status: 500 } });

    render(<FormFill formId="form-1" />);

    expect(await screen.findByText('Failed to load form')).toBeInTheDocument();
    expect(screen.queryByText(/form not found/i)).not.toBeInTheDocument();
  });

  it('shows an access-denied message with a link back to /forms on a 403', async () => {
    respond({ '/api/forms/form-1': { ok: false, status: 403 } });

    render(<FormFill formId="form-1" />);

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('You do not have access to this form');
    const link = within(alert).getByRole('link', { name: 'Back to your forms' });
    expect(link).toHaveAttribute('href', '/forms');
  });

  it('shows a generic load error when the request rejects with a non-Error value', async () => {
    mockAuthFetch.mockRejectedValue('offline');

    render(<FormFill formId="form-1" />);

    expect(await screen.findByText('Failed to load form')).toBeInTheDocument();
  });

  it('resumes from the saved draft when one exists', async () => {
    respond({
      '/api/forms/form-1': schemaOk,
      '/api/forms/form-1/draft': { ok: true, json: async () => ({ draft: { current_step: 2, data: {} } }) },
    });

    render(<FormFill formId="form-1" />);

    expect(await screen.findByText('Resumed at step 2')).toBeInTheDocument();
  });

  it('still opens the form from scratch when loading the draft fails', async () => {
    respond({ '/api/forms/form-1': schemaOk, '/api/forms/form-1/draft': { ok: false, status: 500 } });

    render(<FormFill formId="form-1" />);

    expect(await screen.findByText('Rendering: Intake Form')).toBeInTheDocument();
    expect(screen.getByText('Fresh start')).toBeInTheDocument();
  });

  it('renders nothing when the server returns an empty schema body', async () => {
    respond({ '/api/forms/form-1': { ok: true, json: async () => null }, '/api/forms/form-1/draft': noDraft });

    const { container } = render(<FormFill formId="form-1" />);

    await screen.findByText(/loading/i);
    await vi.waitFor(() => expect(screen.queryByText(/loading/i)).not.toBeInTheDocument());
    expect(container).toBeEmptyDOMElement();
  });

  it('reports a generic submit error when the failure response body is not JSON', async () => {
    respond({
      '/api/forms/form-1': schemaOk,
      '/api/forms/form-1/draft': noDraft,
      '/api/forms/form-1/submit': { ok: false, status: 502, json: async () => { throw new SyntaxError('bad json'); } },
    });

    render(<FormFill formId="form-1" />);
    await userEvent.setup().click(await screen.findByRole('button', { name: 'Submit' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Failed to submit form');
    expect(screen.queryByText(/submitted successfully/i)).not.toBeInTheDocument();
  });

  it('reports the server error message without details when none are given', async () => {
    respond({
      '/api/forms/form-1': schemaOk,
      '/api/forms/form-1/draft': noDraft,
      '/api/forms/form-1/submit': { ok: false, status: 403, json: async () => ({ error: 'Access denied' }) },
    });

    render(<FormFill formId="form-1" />);
    await userEvent.setup().click(await screen.findByRole('button', { name: 'Submit' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(/^Access denied$/);
  });
});
