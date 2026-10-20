import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { FormRenderer } from '@/components/forms/FormRenderer';
import type { FormDraft, FormSchema } from '@/lib/forms/types';

const schema = {
  id: 'form-1',
  name: 'Build sheet',
  steps: [
    {
      id: 'details',
      title: 'Details',
      description: 'About the job',
      fields: [
        { id: 'name', type: 'text', label: 'Name', validation: { required: true } },
        { id: 'qty', type: 'number', label: 'Qty', validation: { min: 2, max: 9 } },
        { id: 'code', type: 'text', label: 'Code', validation: { pattern: '^[A-Z]+$' } },
        { id: 'free', type: 'number', label: 'Free number' },
      ],
    },
    {
      id: 'extras',
      title: 'Extras',
      fields: [{ id: 'notes', type: 'text', label: 'Notes' }],
    },
    {
      id: 'hidden',
      title: 'Hidden step',
      showIf: [{ field: 'details.name', operator: 'eq', value: 'show' }],
      fields: [{ id: 'h', type: 'text', label: 'H' }],
    },
  ],
} as unknown as FormSchema;

const draftAt = (current_step: number, data: Record<string, Record<string, unknown>> = {}) =>
  ({ current_step, data }) as unknown as FormDraft;

const setup = (props: Partial<Parameters<typeof FormRenderer>[0]> = {}) => {
  const onSave = vi.fn().mockResolvedValue(undefined);
  const onSubmit = vi.fn().mockResolvedValue(undefined);
  render(<FormRenderer schema={schema} onSave={onSave} onSubmit={onSubmit} autoSaveInterval={0} {...props} />);
  return { onSave, onSubmit };
};

afterEach(() => vi.restoreAllMocks());

describe('FormRenderer steps and validation', () => {
  it('shows the step title, description and progress, skipping a step hidden by its showIf', () => {
    setup();
    expect(screen.getByText('Details')).toBeInTheDocument();
    expect(screen.getByText('About the job')).toBeInTheDocument();
    expect(screen.getByText('Step 1 of 2')).toBeInTheDocument();
  });

  it('reports an invalid step for a draft past the last step', () => {
    setup({ draft: draftAt(5) });
    expect(screen.getByText('Invalid step')).toBeInTheDocument();
  });

  it('shows required, min and pattern errors and does not advance', async () => {
    const { onSave } = setup();
    await userEvent.type(screen.getByRole('spinbutton', { name: 'Qty' }), '1');
    await userEvent.type(screen.getByRole('textbox', { name: 'Code' }), 'abc');
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByText('Name is required')).toBeInTheDocument();
    expect(screen.getByText('Qty must be at least 2')).toBeInTheDocument();
    expect(screen.getByText('Code format is invalid')).toBeInTheDocument();
    expect(onSave).not.toHaveBeenCalled();
  });

  it('shows a max error and clears an error when its field changes', async () => {
    setup();
    await userEvent.type(screen.getByRole('spinbutton', { name: 'Qty' }), '12');
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByText('Qty must be at most 9')).toBeInTheDocument();
    await userEvent.type(screen.getByRole('textbox', { name: /^Name/ }), 'A');
    expect(screen.queryByText('Name is required')).not.toBeInTheDocument();
  });

  it('saves and advances on a valid step, then goes back with Previous', async () => {
    const { onSave } = setup();
    await userEvent.type(screen.getByRole('textbox', { name: /^Name/ }), 'Ada');
    await userEvent.type(screen.getByRole('spinbutton', { name: 'Qty' }), '5');
    await userEvent.type(screen.getByRole('textbox', { name: 'Code' }), 'ABC');
    await userEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(await screen.findByText('Extras')).toBeInTheDocument();
    expect(onSave).toHaveBeenCalledWith({ details: { name: 'Ada', qty: 5, code: 'ABC' } }, 0);
    await userEvent.click(screen.getByRole('button', { name: 'Previous' }));
    expect(screen.getByText('Details')).toBeInTheDocument();
  });
});

describe('FormRenderer saving and submitting', () => {
  it('shows Saving while a draft save is pending and logs a failed save', async () => {
    let finish: (v?: unknown) => void = () => {};
    const onSave = vi.fn().mockImplementationOnce(() => new Promise((r) => (finish = r)));
    setup({ onSave });
    await userEvent.click(screen.getByRole('button', { name: 'Save Draft' }));
    expect(screen.getByRole('button', { name: 'Saving...' })).toBeDisabled();
    expect(screen.getByText('Auto-saving...')).toBeInTheDocument();
    finish();
    expect(await screen.findByRole('button', { name: 'Save Draft' })).toBeEnabled();

    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    onSave.mockRejectedValueOnce(new Error('offline'));
    await userEvent.click(screen.getByRole('button', { name: 'Save Draft' }));
    await waitFor(() => expect(error).toHaveBeenCalledWith('Save error:', expect.any(Error)));
  });

  it('submits on the last step, shows Submitting, and logs a failed submit', async () => {
    let finish: (v?: unknown) => void = () => {};
    const onSubmit = vi.fn().mockImplementationOnce(() => new Promise((r) => (finish = r)));
    setup({ onSubmit, draft: draftAt(1, { details: { name: 'Ada' } }) });
    await userEvent.click(screen.getByRole('button', { name: 'Submit' }));
    expect(screen.getByRole('button', { name: 'Submitting...' })).toBeDisabled();
    expect(onSubmit).toHaveBeenCalledWith({ details: { name: 'Ada' } });
    finish();
    expect(await screen.findByRole('button', { name: 'Submit' })).toBeEnabled();

    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    onSubmit.mockRejectedValueOnce(new Error('down'));
    await userEvent.click(screen.getByRole('button', { name: 'Submit' }));
    await waitFor(() => expect(error).toHaveBeenCalledWith('Submit error:', expect.any(Error)));
  });

  it('does not submit when the last step is invalid', async () => {
    const one = { ...schema, steps: [schema.steps[0]] } as FormSchema;
    const { onSubmit } = setup({ schema: one });
    await userEvent.click(screen.getByRole('button', { name: 'Submit' }));
    expect(screen.getByText('Name is required')).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('auto-saves on its interval only once there is data', async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    setup({ onSave, autoSaveInterval: 20 });
    await new Promise((r) => setTimeout(r, 60));
    expect(onSave).not.toHaveBeenCalled();
    await userEvent.type(screen.getByRole('textbox', { name: /^Name/ }), 'A');
    await waitFor(() => expect(onSave).toHaveBeenCalledWith({ details: { name: 'A' } }, 0));
  });

  it('auto-saves every 30 seconds by default', () => {
    vi.useFakeTimers();
    try {
      const onSave = vi.fn().mockResolvedValue(undefined);
      render(
        <FormRenderer schema={schema} draft={draftAt(0, { details: { name: 'A' } })} onSave={onSave} onSubmit={vi.fn()} />
      );
      vi.advanceTimersByTime(30000);
      expect(onSave).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('FormRenderer group toggles', () => {
  it('records a group toggle in the step data under the toggle key', async () => {
    const withGroup = {
      id: 'g',
      steps: [
        {
          id: 's',
          title: 'Rows',
          fields: [
            {
              id: 'rows',
              type: 'group',
              label: 'Rows',
              rowToggles: [{ id: 'skip', label: 'Waive lot', childId: 'lot', mode: 'waive' }],
              children: [{ id: 'lot', type: 'text', label: 'Lot', validation: { required: true } }],
            },
          ],
        },
      ],
    } as unknown as FormSchema;
    const { onSubmit } = setup({ schema: withGroup });
    await userEvent.click(screen.getByRole('checkbox', { name: 'Waive lot' }));
    await userEvent.click(screen.getByRole('button', { name: 'Submit' }));
    expect(onSubmit).toHaveBeenCalledWith({ s: { rows__toggles: { skip: true } } });
  });
});
