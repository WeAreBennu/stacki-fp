import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ItarAcknowledgeDialog } from '@/components/flows/ItarAcknowledgeDialog';

describe('ItarAcknowledgeDialog', () => {
  it('renders an accessible modal dialog with title, explanation, and action buttons', () => {
    render(
      <ItarAcknowledgeDialog
        open
        onAcknowledge={vi.fn()}
        onCancel={vi.fn()}
        onDismiss={vi.fn()}
      />,
    );

    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeInTheDocument();
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog).toHaveAttribute('aria-labelledby');
    expect(dialog).toHaveAttribute('aria-describedby');

    expect(screen.getByRole('heading', { name: /ITAR/i })).toBeInTheDocument();
    expect(screen.getByText(/do not enter ITAR-controlled data/i)).toBeInTheDocument();
    expect(screen.getByText(/file uploads will be disabled/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Acknowledge' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Close' })).toBeInTheDocument();
  });

  it('calls only onAcknowledge when Acknowledge is clicked', async () => {
    const user = userEvent.setup();
    const onAcknowledge = vi.fn();
    const onCancel = vi.fn();
    const onDismiss = vi.fn();

    render(
      <ItarAcknowledgeDialog
        open
        onAcknowledge={onAcknowledge}
        onCancel={onCancel}
        onDismiss={onDismiss}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Acknowledge' }));
    expect(onAcknowledge).toHaveBeenCalledOnce();
    expect(onCancel).not.toHaveBeenCalled();
    expect(onDismiss).not.toHaveBeenCalled();
  });

  it('calls only onCancel when Cancel is clicked', async () => {
    const user = userEvent.setup();
    const onAcknowledge = vi.fn();
    const onCancel = vi.fn();
    const onDismiss = vi.fn();

    render(
      <ItarAcknowledgeDialog
        open
        onAcknowledge={onAcknowledge}
        onCancel={onCancel}
        onDismiss={onDismiss}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onCancel).toHaveBeenCalledOnce();
    expect(onAcknowledge).not.toHaveBeenCalled();
    expect(onDismiss).not.toHaveBeenCalled();
  });

  it('calls onDismiss when the top-right Close (X) button is clicked', async () => {
    const user = userEvent.setup();
    const onAcknowledge = vi.fn();
    const onCancel = vi.fn();
    const onDismiss = vi.fn();

    render(
      <ItarAcknowledgeDialog
        open
        onAcknowledge={onAcknowledge}
        onCancel={onCancel}
        onDismiss={onDismiss}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Close' }));
    expect(onDismiss).toHaveBeenCalledOnce();
    expect(onAcknowledge).not.toHaveBeenCalled();
    expect(onCancel).not.toHaveBeenCalled();
  });

  it('calls onDismiss when Escape is pressed', async () => {
    const user = userEvent.setup();
    const onDismiss = vi.fn();

    render(
      <ItarAcknowledgeDialog
        open
        onAcknowledge={vi.fn()}
        onCancel={vi.fn()}
        onDismiss={onDismiss}
      />,
    );

    await user.keyboard('{Escape}');
    expect(onDismiss).toHaveBeenCalled();
  });

  it('does not render when closed', () => {
    render(
      <ItarAcknowledgeDialog
        open={false}
        onAcknowledge={vi.fn()}
        onCancel={vi.fn()}
        onDismiss={vi.fn()}
      />,
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
