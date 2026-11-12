import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FormBuilderHeader } from '@/components/dev/FormBuilderHeader';

const form = { id: 'form-1', name: 'Intake' };

describe('FormBuilderHeader (coverage)', () => {
  it('titles the edited form and wires save, cancel and delete', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    const onCancel = vi.fn();
    render(<FormBuilderHeader form={form} saving={false} onSave={onSave} onCancel={onCancel} />);
    expect(screen.getByRole('heading', { level: 1, name: 'Edit form' })).toBeInTheDocument();
    expect(screen.getByText('Developer · Forms · Edit')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Delete form' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Save form' }));
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onSave).toHaveBeenCalledTimes(1);
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('disables save while saving', () => {
    render(<FormBuilderHeader form={form} saving={true} onSave={() => {}} onCancel={() => {}} />);
    expect(screen.getByRole('button', { name: 'Saving...' })).toBeDisabled();
  });
});
