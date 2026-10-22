import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SubmissionList } from '@/components/admin/SubmissionList';

const authFetchMock = vi.fn();
vi.mock('@/lib/db/authFetch', () => ({
  authFetch: (...args: unknown[]) => authFetchMock(...args),
}));

type EditDialogProps = {
  submission: { id: string; user_email?: string };
  onClose: () => void;
  onUpdated: () => void;
  onConflict?: (latest: unknown) => void;
};
const editDialogProps: EditDialogProps[] = [];
vi.mock('@/components/admin/SubmissionEditDialog', () => ({
  SubmissionEditDialog: (props: EditDialogProps) => {
    editDialogProps.push(props);
    return <div role="dialog" aria-label="Edit dialog">editing {props.submission.id}</div>;
  },
  getStatusColor: () => 'bg-test',
}));

vi.mock('@/components/admin/AdminNav', () => ({
  AdminNav: () => <nav aria-label="admin nav" />,
}));

const sub = (id: string, extra: Record<string, unknown> = {}) => ({
  id,
  user_email: `${id}@example.com`,
  user_role: 'client',
  status: 'submitted',
  form_data: {},
  created_at: '2026-09-15T10:00:00Z',
  ...extra,
});

const ID1 = '11111111-1111-4111-8111-111111111111';
const ID2 = '22222222-2222-4222-8222-222222222222';

const page = (submissions: unknown[], extra: Record<string, unknown> = {}) => ({
  ok: true,
  json: async () => ({ submissions, total: submissions.length, page: 1, limit: 50, totalPages: 1, ...extra }),
});

describe('SubmissionList (coverage)', () => {
  beforeEach(() => {
    authFetchMock.mockReset();
    editDialogProps.length = 0;
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('loads the first page and shows a singular or plural total', async () => {
    authFetchMock.mockResolvedValueOnce(page([sub(ID1)], { total: 1 }));
    render(<SubmissionList />);
    expect(await screen.findByText('1 total submission')).toBeInTheDocument();
    expect(authFetchMock).toHaveBeenCalledWith('/api/submissions?page=1&limit=50');
  });

  it('shows the empty state and plural total for zero results', async () => {
    authFetchMock.mockResolvedValueOnce(page([], { total: 0 }));
    render(<SubmissionList />);
    expect(await screen.findByText('No submissions found')).toBeInTheDocument();
    expect(screen.getByText('0 total submissions')).toBeInTheDocument();
  });

  it('shows the status text and the short id', async () => {
    authFetchMock.mockResolvedValueOnce(
      page([sub(ID1, { status: 'under_review' })])
    );
    render(<SubmissionList />);
    expect((await screen.findAllByText('under review')).length).toBeGreaterThan(0);
    expect(screen.getByText(`${ID1.slice(0, 8)}...`)).toBeInTheDocument();
  });

  it('searches on button click and on Enter, sending the search term and resetting the page', async () => {
    const user = userEvent.setup();
    authFetchMock.mockResolvedValue(page([sub(ID1)]));
    render(<SubmissionList />);
    await screen.findByText('1 total submission');

    const input = screen.getByPlaceholderText('Search submissions...');
    await user.type(input, 'acme');
    await user.click(screen.getByRole('button', { name: 'Search' }));
    await waitFor(() =>
      expect(authFetchMock).toHaveBeenLastCalledWith('/api/submissions?page=1&limit=50&search=acme')
    );

    await user.type(input, 'x{Enter}');
    await waitFor(() =>
      expect(authFetchMock).toHaveBeenLastCalledWith('/api/submissions?page=1&limit=50&search=acmex')
    );
  });

  it('toggles status filters on and off and sends them as a comma list', async () => {
    const user = userEvent.setup();
    authFetchMock.mockResolvedValue(page([sub(ID1)]));
    render(<SubmissionList />);
    await screen.findByText('1 total submission');

    await user.click(screen.getByRole('button', { name: 'submitted' }));
    await waitFor(() =>
      expect(authFetchMock).toHaveBeenLastCalledWith('/api/submissions?page=1&limit=50&status=submitted')
    );
    expect(screen.getByRole('button', { name: 'submitted' }).className).toContain('bg-test');

    await user.click(screen.getByRole('button', { name: 'approved' }));
    await waitFor(() =>
      expect(authFetchMock).toHaveBeenLastCalledWith(
        '/api/submissions?page=1&limit=50&status=submitted%2Capproved'
      )
    );

    await user.click(screen.getByRole('button', { name: 'submitted' }));
    await waitFor(() =>
      expect(authFetchMock).toHaveBeenLastCalledWith('/api/submissions?page=1&limit=50&status=approved')
    );
    expect(screen.getByRole('button', { name: 'submitted' }).className).toContain('bg-gray-100');
  });

  it('shows the list error with retry, and a generic message for non-Error failures', async () => {
    const user = userEvent.setup();
    authFetchMock.mockResolvedValueOnce({ ok: false, json: async () => ({}) });
    authFetchMock.mockResolvedValueOnce(page([sub(ID1)]));
    render(<SubmissionList />);
    expect(await screen.findByText('Failed to fetch submissions')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('1 total submission')).toBeInTheDocument();

    authFetchMock.mockRejectedValueOnce('odd');
    await user.click(screen.getByRole('button', { name: 'Search' }));
    expect(await screen.findByText('Failed to load submissions')).toBeInTheDocument();
  });

  it('ignores a slower earlier response when a newer request has been issued', async () => {
    const user = userEvent.setup();
    let resolveFirst: (v: unknown) => void = () => {};
    authFetchMock.mockResolvedValueOnce(page([sub(ID1)], { total: 1 })); // initial load
    authFetchMock.mockImplementationOnce(() => new Promise((r) => { resolveFirst = r; })); // slow search
    authFetchMock.mockResolvedValueOnce(page([sub(ID2)], { total: 1 })); // newer search
    render(<SubmissionList />);
    await screen.findByText('1 total submission');

    await user.click(screen.getByRole('button', { name: 'Search' }));
    await user.click(screen.getByRole('button', { name: 'Search' }));
    expect(await screen.findByText(`${ID2.slice(0, 8)}...`)).toBeInTheDocument();

    resolveFirst(page([sub(ID1), sub(ID2)], { total: 2 }));
    await new Promise((r) => setTimeout(r, 0));
    expect(screen.getByText('1 total submission')).toBeInTheDocument();
    expect(screen.queryByText(`${ID1.slice(0, 8)}...`)).toBeNull();
  });

  it('ignores a stale failure when a newer request has been issued', async () => {
    const user = userEvent.setup();
    let rejectFirst: (e: unknown) => void = () => {};
    authFetchMock.mockResolvedValueOnce(page([sub(ID1)], { total: 1 })); // initial load
    authFetchMock.mockImplementationOnce(() => new Promise((_, rej) => { rejectFirst = rej; })); // slow search
    authFetchMock.mockResolvedValueOnce(page([sub(ID2)], { total: 1 })); // newer search
    render(<SubmissionList />);
    await screen.findByText('1 total submission');

    await user.click(screen.getByRole('button', { name: 'Search' }));
    await user.click(screen.getByRole('button', { name: 'Search' }));
    expect(await screen.findByText(`${ID2.slice(0, 8)}...`)).toBeInTheDocument();

    rejectFirst(new Error('late failure'));
    await new Promise((r) => setTimeout(r, 0));
    expect(screen.queryByText('late failure')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Retry' })).toBeNull();
  });

  it('selects rows one by one, select-all toggles, and the bar reports the count', async () => {
    const user = userEvent.setup();
    authFetchMock.mockResolvedValue(page([sub(ID1), sub(ID2)], { total: 2 }));
    render(<SubmissionList />);
    await screen.findByText('2 total submissions');

    const boxes = screen.getAllByRole('checkbox');
    const header = boxes[0];
    await user.click(boxes[1]);
    expect(screen.getByText('1 submission selected')).toBeInTheDocument();
    await user.click(boxes[2]);
    expect(screen.getByText('2 submissions selected')).toBeInTheDocument();
    expect(header).toBeChecked();

    await user.click(boxes[1]);
    expect(screen.getByText('1 submission selected')).toBeInTheDocument();

    await user.click(header);
    expect(screen.getByText('2 submissions selected')).toBeInTheDocument();
    await user.click(header);
    expect(screen.queryByText(/selected$/)).toBeNull();
  });

  it('bulk updates the selected rows to the chosen status and clears the selection', async () => {
    const user = userEvent.setup();
    authFetchMock.mockResolvedValue(page([sub(ID1)]));
    render(<SubmissionList />);
    await screen.findByText('1 total submission');

    await user.click(screen.getAllByRole('checkbox')[1]);
    await user.selectOptions(screen.getByRole('combobox'), 'approved');
    authFetchMock.mockResolvedValueOnce({ ok: true, json: async () => ({}) });
    await user.click(screen.getByRole('button', { name: 'Update Status' }));

    expect(authFetchMock).toHaveBeenCalledWith('/api/submissions/bulk', expect.objectContaining({
      method: 'POST',
      body: JSON.stringify({ ids: [ID1], status: 'approved' }),
    }));
    await waitFor(() => expect(screen.queryByText(/selected$/)).toBeNull());
  });

  it('shows the bulk error when the update fails, and Clear empties the selection', async () => {
    const user = userEvent.setup();
    authFetchMock.mockResolvedValue(page([sub(ID1)]));
    render(<SubmissionList />);
    await screen.findByText('1 total submission');

    await user.click(screen.getAllByRole('checkbox')[1]);
    authFetchMock.mockResolvedValueOnce({ ok: false, json: async () => ({}) });
    await user.click(screen.getByRole('button', { name: 'Update Status' }));
    expect(await screen.findByText('Failed to update submissions')).toBeInTheDocument();

    authFetchMock.mockRejectedValueOnce('nope');
    await user.click(screen.getByRole('button', { name: 'Update Status' }));
    expect(await screen.findByText('Failed to update submissions')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Clear' }));
    expect(screen.queryByText(/selected$/)).toBeNull();
  });

  it('hides the bulk bar until at least one row is selected', async () => {
    authFetchMock.mockResolvedValue(page([sub(ID1)]));
    render(<SubmissionList />);
    await screen.findByText('1 total submission');
    expect(screen.queryByRole('button', { name: 'Update Status' })).toBeNull();
  });

  it('exports the current rows as CSV with a dated filename', async () => {
    const user = userEvent.setup();
    authFetchMock.mockResolvedValue(
      page([sub(ID1, { form_data: { company_name: 'Acme, Inc' } }), sub(ID2)])
    );
    const createObjectURL = vi.fn(() => 'blob:mock');
    const revokeObjectURL = vi.fn();
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL, revokeObjectURL }));
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      expect(this.download).toMatch(/^submissions-\d{4}-\d{2}-\d{2}\.csv$/);
      expect(this.href).toBe('blob:mock');
    });

    render(<SubmissionList />);
    await screen.findByText('2 total submissions');
    await user.click(screen.getByRole('button', { name: 'Export CSV' }));

    expect(createObjectURL).toHaveBeenCalledTimes(1);
    const blob = (createObjectURL.mock.calls[0] as unknown[])[0] as Blob;
    expect(blob.type).toBe('text/csv');
    const text = await blob.text();
    const [header, first, second] = text.split('\n');
    expect(header).toBe('ID,User Email,Status,Created At,Company');
    expect(first).toContain('"Acme, Inc"');
    expect(second.endsWith(',""')).toBe(true);
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:mock');
    expect(clickSpy).toHaveBeenCalledTimes(1);
  });

  it('pages through results with Previous and Next, disabled at the ends', async () => {
    const user = userEvent.setup();
    authFetchMock.mockResolvedValueOnce(page([sub(ID1)], { totalPages: 3, total: 120 }));
    render(<SubmissionList />);
    await screen.findByText('120 total submissions');

    expect(screen.getByText('Page 1 of 3')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled();

    authFetchMock.mockResolvedValue(page([sub(ID2)], { totalPages: 3, total: 120 }));
    await user.click(screen.getByRole('button', { name: 'Next' }));
    await waitFor(() => expect(screen.getByText('Page 2 of 3')).toBeInTheDocument());
    expect(authFetchMock).toHaveBeenLastCalledWith('/api/submissions?page=2&limit=50');

    await user.click(screen.getByRole('button', { name: 'Next' }));
    await waitFor(() => expect(screen.getByText('Page 3 of 3')).toBeInTheDocument());
    expect(screen.getByRole('button', { name: 'Next' })).toBeDisabled();

    await user.click(screen.getByRole('button', { name: 'Previous' }));
    await waitFor(() => expect(screen.getByText('Page 2 of 3')).toBeInTheDocument());
  });

  it('opens the edit dialog from View and refreshes when it reports an update', async () => {
    const user = userEvent.setup();
    authFetchMock.mockResolvedValue(page([sub(ID1)]));
    render(<SubmissionList />);
    await screen.findByText('1 total submission');

    await user.click(screen.getByRole('button', { name: 'View' }));
    expect(screen.getByRole('dialog', { name: 'Edit dialog' })).toBeInTheDocument();
    const before = authFetchMock.mock.calls.length;

    const props = editDialogProps[editDialogProps.length - 1];
    fireEvent.click(document.body); // no-op, keeps the dialog mounted
    props.onUpdated();
    await waitFor(() => expect(authFetchMock.mock.calls.length).toBe(before + 1));
    expect(screen.queryByRole('dialog', { name: 'Edit dialog' })).toBeNull();
  });

  it('updates the row in place on conflict so reopening the dialog shows the latest data', async () => {
    const user = userEvent.setup();
    authFetchMock.mockResolvedValue(page([sub(ID1), sub(ID2)], { total: 2 }));
    render(<SubmissionList />);
    await screen.findByText('2 total submissions');

    const viewButtons = screen.getAllByRole('button', { name: 'View' });
    await user.click(viewButtons[0]);
    const before = authFetchMock.mock.calls.length;
    const latest = sub(ID1, { review_notes: 'Updated elsewhere', version: 2 });
    editDialogProps[editDialogProps.length - 1].onConflict!(latest);

    // No refetch: the fresh row came from the 409 response itself.
    expect(authFetchMock.mock.calls.length).toBe(before);

    editDialogProps[editDialogProps.length - 1].onClose();
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Edit dialog' })).toBeNull());

    // The updated row reflects the conflict; the other row is untouched.
    await user.click(screen.getAllByRole('button', { name: 'View' })[0]);
    expect(editDialogProps[editDialogProps.length - 1].submission).toEqual(latest);
    await user.click(screen.getAllByRole('button', { name: 'View' })[1]);
    expect(editDialogProps[editDialogProps.length - 1].submission).toEqual(sub(ID2));
  });

  it('closes the edit dialog without refetching when it is dismissed', async () => {
    const user = userEvent.setup();
    authFetchMock.mockResolvedValue(page([sub(ID1)]));
    render(<SubmissionList />);
    await screen.findByText('1 total submission');
    await user.click(screen.getByRole('button', { name: 'View' }));
    const before = authFetchMock.mock.calls.length;
    editDialogProps[editDialogProps.length - 1].onClose();
    await waitFor(() => expect(screen.queryByRole('dialog', { name: 'Edit dialog' })).toBeNull());
    expect(authFetchMock.mock.calls.length).toBe(before);
  });
});
