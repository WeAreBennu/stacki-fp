// Unit tests for the client's own edit-request status list (issue #88).

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MyEditRequestsList } from '@/components/submissions/MyEditRequestsList';

global.fetch = vi.fn();

function jsonResponse(body: unknown, ok = true) {
  return { ok, json: () => Promise.resolve(body) };
}

describe('MyEditRequestsList', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders nothing when there are no requests', async () => {
    (global.fetch as any).mockResolvedValue(jsonResponse([]));
    const { container } = render(<MyEditRequestsList reference="BS-1" refreshKey={0} />);
    await waitFor(() => expect(global.fetch).toHaveBeenCalled());
    expect(container).toBeEmptyDOMElement();
  });

  it('renders nothing when the fetch fails', async () => {
    (global.fetch as any).mockResolvedValue(jsonResponse(null, false));
    const { container } = render(<MyEditRequestsList reference="BS-1" refreshKey={0} />);
    await waitFor(() => expect(global.fetch).toHaveBeenCalled());
    expect(container).toBeEmptyDOMElement();
  });

  it('renders nothing when the response body is not an array', async () => {
    (global.fetch as any).mockResolvedValue(jsonResponse({ error: 'unexpected shape' }));
    const { container } = render(<MyEditRequestsList reference="BS-1" refreshKey={0} />);
    await waitFor(() => expect(global.fetch).toHaveBeenCalled());
    expect(container).toBeEmptyDOMElement();
  });

  it('renders nothing when the fetch throws', async () => {
    (global.fetch as any).mockRejectedValue(new Error('offline'));
    const { container } = render(<MyEditRequestsList reference="BS-1" refreshKey={0} />);
    await waitFor(() => expect(global.fetch).toHaveBeenCalled());
    expect(container).toBeEmptyDOMElement();
  });

  it('lists each request with its message and status', async () => {
    (global.fetch as any).mockResolvedValue(
      jsonResponse([
        { id: 'r1', message: 'Fix width', status: 'pending', created_at: '2026-09-15T10:00:00Z' },
      ])
    );

    render(<MyEditRequestsList reference="BS-1" refreshKey={0} />);

    expect(await screen.findByText('Fix width')).toBeInTheDocument();
    expect(screen.getByText('pending')).toBeInTheDocument();
  });

  it('refetches when refreshKey changes', async () => {
    (global.fetch as any).mockResolvedValue(jsonResponse([]));
    const { rerender } = render(<MyEditRequestsList reference="BS-1" refreshKey={0} />);
    await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(1));

    rerender(<MyEditRequestsList reference="BS-1" refreshKey={1} />);
    await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(2));
  });

  it("shows QP's note next to the outcome (#251)", async () => {
    (global.fetch as any).mockResolvedValue(
      jsonResponse([
        { id: 'r1', message: 'Fix width', status: 'declined', resolution_note: 'Already correct', created_at: '2026-09-15T10:00:00Z' },
      ])
    );
    render(<MyEditRequestsList reference="BS-1" refreshKey={0} />);
    expect(await screen.findByText('Note from QP: Already correct')).toBeInTheDocument();
  });
});
