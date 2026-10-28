import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Toggle } from '@/components/ui/toggle';

describe('Toggle', () => {
  it('exposes its state through aria-pressed, not only data-state', async () => {
    render(<Toggle>Bold</Toggle>);
    const button = screen.getByRole('button', { name: 'Bold' });
    expect(button).toHaveAttribute('aria-pressed', 'false');

    await userEvent.setup().click(button);
    expect(button).toHaveAttribute('aria-pressed', 'true');
    expect(button).toHaveAttribute('data-state', 'on');
  });

  it('follows a controlled pressed prop and reports clicks', async () => {
    const onPressedChange = vi.fn();
    render(<Toggle variant="chip" pressed onPressedChange={onPressedChange}>approved</Toggle>);
    const chip = screen.getByRole('button', { name: 'approved', pressed: true });

    await userEvent.setup().click(chip);
    expect(onPressedChange).toHaveBeenCalledWith(false);
    expect(chip).toHaveAttribute('aria-pressed', 'true');
  });
});
