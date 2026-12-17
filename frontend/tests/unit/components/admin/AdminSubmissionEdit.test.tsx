import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { authFetch } from '@/lib/db/authFetch';
import { AdminSubmissionEdit } from '@/components/admin/AdminSubmissionEdit';
import { AdminSubmissionEditPage } from '@/components/admin/AdminSubmissionEditPage';
import { answersWith, testModules } from '../../lib/flows/fixtures';

vi.mock('@/lib/db/authFetch', () => ({ authFetch: vi.fn() }));
vi.mock('@/components/auth/RequireAuth', () => ({
  RequireAuth: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

const mocked = vi.mocked(authFetch);
const reply = (status: number, body: unknown = {}) =>
  ({ ok: status < 400, status, json: async () => body }) as unknown as Response;

const baseSubmission = {
  id: 'sub-1',
  reference: 'BS-TEST0001',
  version: 2,
  user_email: 'client@example.com',
  pending_edit_request: false,
};

function editableModules() {
  const modules = testModules();
  const startSlug = Object.keys(modules).find((slug) => slug === 'build-sheet-header') ?? Object.keys(modules)[0];
  modules[startSlug] = {
    ...modules[startSlug],
    steps: [
      {
        id: 'main',
        title: 'Main',
        fields: [
          { id: 'note', type: 'text', label: 'Note', validation: { required: true } },
          { id: 'extra', type: 'text', label: 'Extra detail' },
        ],
      },
    ],
  } as (typeof modules)[string];
  return modules;
}

function flowPayload(note = 'Initial', position: { section: 'start'; step: number } | null = null) {
  return {
    formId: 'f1',
    name: 'QP Build Sheet',
    modules: editableModules(),
    pins: { start: 1 },
    answers: answersWith({
      services: { waferPrep: true },
      start: { main: { note } },
      waferPrep: { main: { note: 'WP' } },
      ending: { main: { note: 'End' } },
    }),
    position,
  };
}

describe('AdminSubmissionEdit', () => {
  beforeEach(() => {
    mocked.mockReset();
    mocked.mockImplementation(async (url: string) => {
      if (url === '/api/submissions/sub-1/flow') return reply(200, flowPayload());
      if (url === '/api/submissions/sub-1/edit-requests') return reply(200, []);
      return reply(200, {});
    });
  });

  it('loads the submitted flow with unfilled fields editable and no Save Draft button or draft calls', async () => {
    const user = userEvent.setup();
    render(<AdminSubmissionEdit submission={baseSubmission} />);

    await screen.findByRole('heading', { name: 'QP Build Sheet' });
    expect(screen.queryByRole('button', { name: 'Save Draft' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /shared start/i }));
    const extraInput = await screen.findByRole('textbox', { name: /extra detail/i });
    expect(extraInput).toHaveValue('');
    await user.type(extraInput, 'Filled in by admin');

    expect(mocked.mock.calls.some(([url]) => String(url).includes('/draft'))).toBe(false);

    // Final page hides the duplicate Submit button when the persistent save bar is rendered
    await user.click(screen.getByRole('button', { name: /ending/i }));
    expect(screen.queryByRole('button', { name: /^submit$/i })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Save changes' })).toBeInTheDocument();
  });

  it('requires an edit reason before saving and sends PATCH with updated form_data and expected_version', async () => {
    const user = userEvent.setup();
    mocked.mockImplementation(async (url: string, init?: RequestInit) => {
      if (url === '/api/submissions/sub-1/flow') return reply(200, flowPayload('Initial'));
      if (url === '/api/submissions/sub-1' && init?.method === 'PATCH') {
        return reply(200, { ...baseSubmission, version: 3 });
      }
      return reply(200, []);
    });

    render(<AdminSubmissionEdit submission={baseSubmission} />);
    await screen.findByRole('heading', { name: 'QP Build Sheet' });

    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(screen.getByText(/edit reason is required/i)).toBeInTheDocument();
    expect(mocked.mock.calls.some(([, init]) => init?.method === 'PATCH')).toBe(false);

    await user.type(screen.getByLabelText(/reason for this edit/i), 'Client requested update');
    expect(screen.queryByText(/edit reason is required/i)).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    await waitFor(() => expect(screen.getByText(/changes saved/i)).toBeInTheDocument());
    const patchCall = mocked.mock.calls.find(([url, init]) => url === '/api/submissions/sub-1' && init?.method === 'PATCH');
    expect(patchCall).toBeDefined();
    const body = JSON.parse(String(patchCall![1]?.body));
    expect(body.edit_reason).toBe('Client requested update');
    expect(body.expected_version).toBe(2);
    expect(body.form_data).toBeDefined();
    expect(screen.getByText(/now on version 3/i)).toBeInTheDocument();
  });

  it('shows a conflict banner on 409 and reloads the latest submission when requested', async () => {
    const user = userEvent.setup();
    let flowLoads = 0;
    mocked.mockImplementation(async (url: string, init?: RequestInit) => {
      if (url === '/api/submissions/sub-1/flow') {
        flowLoads += 1;
        return reply(200, flowPayload(flowLoads === 1 ? 'Old' : 'Latest'));
      }
      if (url === '/api/submissions/sub-1' && init?.method === 'PATCH') {
        return reply(409, { error: 'Modified by someone else', current: { ...baseSubmission, version: 5 } });
      }
      return reply(200, []);
    });

    render(<AdminSubmissionEdit submission={baseSubmission} />);
    await screen.findByRole('heading', { name: 'QP Build Sheet' });

    await user.type(screen.getByLabelText(/reason for this edit/i), 'Fix value');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));

    expect(await screen.findByRole('button', { name: /reload latest/i })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /reload latest/i }));

    await waitFor(() => expect(flowLoads).toBe(2));
    expect(screen.getByText(/version 5/i)).toBeInTheDocument();
  });

  it('shows an error alert when the flow fails to load, returns a non-JSON error, or throws', async () => {
    mocked.mockResolvedValueOnce(reply(409, { error: 'Version is gone' }));
    const { unmount } = render(<AdminSubmissionEditPage submission={baseSubmission} />);
    expect(await screen.findByText('Version is gone')).toBeInTheDocument();
    unmount();

    mocked.mockResolvedValueOnce({ ok: false, status: 500, json: async () => { throw new Error('bad'); } } as any);
    const second = render(<AdminSubmissionEdit submission={baseSubmission} />);
    expect(await screen.findByText(/failed to load this submitted build sheet/i)).toBeInTheDocument();
    second.unmount();

    mocked.mockRejectedValueOnce(new Error('network down'));
    render(<AdminSubmissionEdit submission={baseSubmission} />);
    expect(await screen.findByText(/failed to load this submitted build sheet/i)).toBeInTheDocument();
  });

  it('shows a saving state and surfaces non-conflict PATCH errors', async () => {
    const user = userEvent.setup();
    let resolvePatch!: (value: Response) => void;
    mocked.mockImplementation((url: string, init?: RequestInit) => {
      if (url === '/api/submissions/sub-1/flow') return Promise.resolve(reply(200, flowPayload('Initial')));
      if (url === '/api/submissions/sub-1' && init?.method === 'PATCH') {
        return new Promise((resolve) => { resolvePatch = resolve; });
      }
      return Promise.resolve(reply(200, []));
    });

    render(<AdminSubmissionEdit submission={baseSubmission} />);
    await screen.findByRole('heading', { name: 'QP Build Sheet' });

    await user.type(screen.getByLabelText(/reason for this edit/i), 'Fix value');
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    expect(screen.getByRole('button', { name: 'Saving...' })).toBeDisabled();

    resolvePatch(reply(500, { error: 'Database offline' }));
    expect(await screen.findByText('Database offline')).toBeInTheDocument();
  });
});
