import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FormBuilderHeader } from '@/components/dev/FormBuilderHeader';

describe('FormBuilderHeader (coverage)', () => {
  it('titles a new form and wires save and cancel', async () => {
    const user = userEvent.setup();
    const onSave = vi.fn();
    const onCancel = vi.fn();
    render(<FormBuilderHeader isEdit={false} saving={false} onSave={onSave} onCancel={onCancel} />);
    expect(screen.getByRole('heading', { level: 1, name: 'New form' })).toBeInTheDocument();
    expect(screen.getByText('Developer · Forms · New')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Save form' }));
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(onSave).toHaveBeenCalledTimes(1);
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('offers Delete form for a saved form only', () => {
    const { rerender } = render(
      <FormBuilderHeader isEdit={true} saving={false} onSave={() => {}} onCancel={() => {}} deleteForm={{ id: 'form-1', name: 'Intake' }} />
    );
    expect(screen.getByRole('button', { name: 'Delete form' })).toBeInTheDocument();

    rerender(<FormBuilderHeader isEdit={false} saving={false} onSave={() => {}} onCancel={() => {}} />);
    expect(screen.queryByRole('button', { name: 'Delete form' })).not.toBeInTheDocument();
  });

  it('titles an existing form and disables save while saving', () => {
    render(<FormBuilderHeader isEdit={true} saving={true} onSave={() => {}} onCancel={() => {}} />);
    expect(screen.getByRole('heading', { name: 'Edit form' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Saving...' })).toBeDisabled();
  });
});
