import { useState } from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { FormFill } from '@/components/forms/FormFill';

const mockAuthFetch = vi.fn();
vi.mock('@/lib/db/authFetch', () => ({
  authFetch: (...args: unknown[]) => mockAuthFetch(...args),
}));

// Mirrors how the real MultiStepForm surfaces a rejected onSubmit (catches
// it and displays the message), so this file can verify FormFill throws a
// useful message rather than just that it throws something.
vi.mock('@/components/forms/MultiStepForm', () => ({
  MultiStepForm: ({ schema, onSubmit }: any) => {
    const [error, setError] = useState<string | null>(null);
    return (
      <div>
        <div>Rendering: {schema.name}</div>
        <button
          onClick={() =>
            onSubmit({ step_1: { name: 'Ada' } }).catch((err: Error) => setError(err.message))
          }
        >
          Submit
        </button>
        {error && <div>Submit error: {error}</div>}
      </div>
    );
  },
}));

const schema = {
  id: 'form-1',
  name: 'Intake Form',
  version: 1,
  steps: [{ id: 'step_1', title: 'Step 1', fields: [] }],
  created_at: 't',
  updated_at: 't',
  created_by: 'u1',
};

describe('FormFill', () => {
  beforeEach(() => {
    mockAuthFetch.mockReset();
  });

  it('shows a loading state, then renders the form once the schema loads', async () => {
    mockAuthFetch.mockImplementation((url: string) => {
      if (url === '/api/forms/form-1') {
        return Promise.resolve({ ok: true, json: async () => schema });
      }
      return Promise.resolve({ ok: true, json: async () => ({ draft: null }) });
    });

    render(<FormFill formId="form-1" />);

    expect(screen.getByText(/loading/i)).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText('Rendering: Intake Form')).toBeInTheDocument());
  });

  it('shows the document number and revision subheader when both are present', async () => {
    mockAuthFetch.mockImplementation((url: string) => {
      if (url === '/api/forms/form-1') {
        return Promise.resolve({ ok: true, json: async () => ({ ...schema, documentNumber: 'FM-1234', documentRevision: 'A' }) });
      }
      return Promise.resolve({ ok: true, json: async () => ({ draft: null }) });
    });

    render(<FormFill formId="form-1" />);

    await waitFor(() => expect(screen.getByText('Document No: FM-1234 Rev A')).toBeInTheDocument());
  });

  it('shows the document number alone when revision is absent, via formatDocumentReference', async () => {
    mockAuthFetch.mockImplementation((url: string) => {
      if (url === '/api/forms/form-1') {
        return Promise.resolve({ ok: true, json: async () => ({ ...schema, documentNumber: 'FM-1234' }) });
      }
      return Promise.resolve({ ok: true, json: async () => ({ draft: null }) });
    });

    render(<FormFill formId="form-1" />);

    await waitFor(() => expect(screen.getByText('Document No: FM-1234')).toBeInTheDocument());
  });

  it('shows no subheader when documentNumber is missing', async () => {
    mockAuthFetch.mockImplementation((url: string) => {
      if (url === '/api/forms/form-1') {
        return Promise.resolve({ ok: true, json: async () => schema });
      }
      return Promise.resolve({ ok: true, json: async () => ({ draft: null }) });
    });

    render(<FormFill formId="form-1" />);

    await waitFor(() => expect(screen.getByText('Rendering: Intake Form')).toBeInTheDocument());
    expect(screen.queryByText(/Document No:/)).not.toBeInTheDocument();
  });

  it('tells the client to send ITAR-controlled data outside the portal', async () => {
    mockAuthFetch.mockImplementation((url: string) =>
      Promise.resolve({ ok: true, json: async () => (url === '/api/forms/form-1' ? schema : { draft: null }) })
    );

    render(<FormFill formId="form-1" />);

    const notice = await screen.findByRole('complementary', { name: 'ITAR-controlled data' });
    expect(notice).toHaveTextContent(/Do not enter ITAR-controlled data/);
    expect(notice).toHaveTextContent(/send it to QP separately, outside this portal/);
  });

  it('shows an error when the form does not exist', async () => {
    mockAuthFetch.mockResolvedValue({ ok: false, status: 404 });

    render(<FormFill formId="missing" />);

    await waitFor(() => expect(screen.getByText(/form not found/i)).toBeInTheDocument());
  });

  it('submits via the real submit API and shows a success message', async () => {
    mockAuthFetch.mockImplementation((url: string, options?: RequestInit) => {
      if (url === '/api/forms/form-1') {
        return Promise.resolve({ ok: true, json: async () => schema });
      }
      if (url === '/api/forms/form-1/draft') {
        return Promise.resolve({ ok: true, json: async () => ({ draft: null }) });
      }
      if (url === '/api/forms/form-1/submit') {
        expect(options?.method).toBe('POST');
        return Promise.resolve({ ok: true, json: async () => ({ id: 'submission-1' }) });
      }
      throw new Error(`Unexpected authFetch call: ${url}`);
    });

    render(<FormFill formId="form-1" />);
    await waitFor(() => screen.getByText('Rendering: Intake Form'));

    screen.getByText('Submit').click();

    await waitFor(() => expect(screen.getByText(/submitted successfully/i)).toBeInTheDocument());
  });

  it('surfaces field-level validation details from the server, not just a generic message', async () => {
    mockAuthFetch.mockImplementation((url: string) => {
      if (url === '/api/forms/form-1') {
        return Promise.resolve({ ok: true, json: async () => schema });
      }
      if (url === '/api/forms/form-1/draft') {
        return Promise.resolve({ ok: true, json: async () => ({ draft: null }) });
      }
      if (url === '/api/forms/form-1/submit') {
        return Promise.resolve({
          ok: false,
          status: 400,
          json: async () => ({
            error: 'Validation failed',
            details: { 'step_1.name': 'Name is required' },
          }),
        });
      }
      throw new Error(`Unexpected authFetch call: ${url}`);
    });

    render(<FormFill formId="form-1" />);
    await waitFor(() => screen.getByText('Rendering: Intake Form'));

    screen.getByText('Submit').click();

    await waitFor(() =>
      expect(screen.getByText(/Name is required/)).toBeInTheDocument()
    );
  });
});
