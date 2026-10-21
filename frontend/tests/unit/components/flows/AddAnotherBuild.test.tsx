import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AddAnotherBuild } from '@/components/flows/AddAnotherBuild';

function setup() {
  const onAdd = vi.fn();
  const onContinue = vi.fn();
  const onBack = vi.fn();
  render(<AddAnotherBuild onAdd={onAdd} onContinue={onContinue} onBack={onBack} />);
  return { onAdd, onContinue, onBack };
}

describe('AddAnotherBuild', () => {
  it('shows the heading and one button per build type', () => {
    setup();
    expect(screen.getByRole('heading', { name: 'Add another build?' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add a Standard assembly build' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add a Overmold build' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add a BGA / Flip chip / COB build' })).toBeInTheDocument();
  });

  it('calls onAdd with the chosen type', async () => {
    const user = userEvent.setup();
    const { onAdd } = setup();
    await user.click(screen.getByRole('button', { name: 'Add a Overmold build' }));
    expect(onAdd).toHaveBeenCalledWith('overmold');
  });

  it('calls onContinue and onBack from their buttons', async () => {
    const user = userEvent.setup();
    const { onContinue, onBack } = setup();
    await user.click(screen.getByRole('button', { name: 'Continue' }));
    await user.click(screen.getByRole('button', { name: 'Back' }));
    expect(onContinue).toHaveBeenCalledTimes(1);
    expect(onBack).toHaveBeenCalledTimes(1);
  });
});
