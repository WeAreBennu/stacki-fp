import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import { FieldHelp } from '@/components/forms/FieldHelp';

describe('FieldHelp', () => {
  it('names the trigger after the field', () => {
    render(<FieldHelp label="Die thickness" text="Measured after back grinding." />);
    expect(screen.getByRole('button', { name: 'Help for Die thickness' })).toBeInTheDocument();
  });

  it('shows the help text on a tap or click, not only on hover', async () => {
    render(<FieldHelp label="Die thickness" text="Measured after back grinding." />);
    expect(screen.queryByText('Measured after back grinding.')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Help for Die thickness' }));

    expect(await screen.findByText('Measured after back grinding.')).toBeInTheDocument();
  });

  it('closes again with Escape', async () => {
    render(<FieldHelp label="Die thickness" text="Measured after back grinding." />);
    await userEvent.click(screen.getByRole('button', { name: 'Help for Die thickness' }));
    await screen.findByText('Measured after back grinding.');

    await userEvent.keyboard('{Escape}');

    expect(screen.queryByText('Measured after back grinding.')).not.toBeInTheDocument();
  });

  it('gives the 16px icon a 44px hit area', () => {
    render(<FieldHelp label="Die thickness" text="Measured after back grinding." />);
    expect(screen.getByRole('button', { name: 'Help for Die thickness' })).toHaveClass('after:-inset-3.5');
  });
});
