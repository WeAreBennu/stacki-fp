import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SaveDraftButton } from '@/components/flows/SaveDraftButton';

describe('SaveDraftButton', () => {
  it('saves the draft when pressed', async () => {
    const save = vi.fn();
    render(<SaveDraftButton saveDraft={{ save, saving: false }} />);
    await userEvent.click(screen.getByRole('button', { name: 'Save Draft' }));
    expect(save).toHaveBeenCalledTimes(1);
  });

  it('shows Saving and is disabled while the save runs', () => {
    render(<SaveDraftButton saveDraft={{ save: vi.fn(), saving: true }} />);
    expect(screen.getByRole('button', { name: 'Saving...' })).toBeDisabled();
  });
});
