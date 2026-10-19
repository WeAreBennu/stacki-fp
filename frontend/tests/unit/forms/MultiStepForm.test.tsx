import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MultiStepForm } from '@/components/forms/MultiStepForm';
import type { FormSchema } from '@/lib/forms/types';

vi.mock('@/lib/db/supabase', () => ({
  supabase: {
    auth: {
      getSession: vi.fn().mockResolvedValue({
        data: { session: { access_token: 'test-token' } },
      }),
    },
  },
}));

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true }));
});

const schema: FormSchema = {
  id: 'form_1',
  slug: 'test-form',
  name: 'Test Form',
  version: 1,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
  created_by: 'system',
  steps: [
    {
      id: 'step_1',
      title: 'Step One',
      fields: [{ id: 'name', type: 'text', label: 'Name', validation: { required: true } }],
    },
    {
      id: 'step_2',
      title: 'Step Two',
      fields: [{ id: 'email', type: 'email', label: 'Email' }],
    },
  ],
};

describe('MultiStepForm', () => {
  it('renders the first step of the schema', () => {
    render(<MultiStepForm schema={schema} onSubmit={vi.fn()} />);

    expect(screen.getByText('Step One')).toBeInTheDocument();
    expect(screen.getByLabelText(/Name/)).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Step 1 of 2');
  });

  it('blocks navigation to the next step when a required field is missing', async () => {
    const user = userEvent.setup();
    render(<MultiStepForm schema={schema} onSubmit={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: 'Next' }));

    expect(screen.getByText('Name is required')).toBeInTheDocument();
    expect(screen.getByText('Step One')).toBeInTheDocument();
  });

  it('advances to the next step once required fields are filled', async () => {
    const user = userEvent.setup();
    render(<MultiStepForm schema={schema} onSubmit={vi.fn()} />);

    await user.type(screen.getByLabelText(/Name/), 'Ada');
    await user.click(screen.getByRole('button', { name: 'Next' }));

    expect(screen.getByText('Step Two')).toBeInTheDocument();
  });

  it('disables the Previous button on the first step', () => {
    render(<MultiStepForm schema={schema} onSubmit={vi.fn()} />);

    expect(screen.getByRole('button', { name: 'Previous' })).toBeDisabled();
  });

  it('resumes from a draft at its saved step with its saved data', () => {
    render(
      <MultiStepForm
        schema={schema}
        draft={{
          id: 'draft_1',
          form_id: 'form_1',
          user_id: 'user_1',
          current_step: 1,
          completed_steps: [0],
          data: { step_1: { name: 'Ada' } },
          created_at: '2026-01-01T00:00:00Z',
          updated_at: '2026-01-01T00:00:00Z',
          last_saved_at: '2026-01-01T00:00:00Z',
        }}
        onSubmit={vi.fn()}
      />
    );

    expect(screen.getByText('Step Two')).toBeInTheDocument();
  });

  it('shows a Submit button on the last step and calls onSubmit with the full form data', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);

    render(
      <MultiStepForm
        schema={schema}
        draft={{
          id: 'draft_1',
          form_id: 'form_1',
          user_id: 'user_1',
          current_step: 1,
          completed_steps: [0],
          data: { step_1: { name: 'Ada' } },
          created_at: '2026-01-01T00:00:00Z',
          updated_at: '2026-01-01T00:00:00Z',
          last_saved_at: '2026-01-01T00:00:00Z',
        }}
        onSubmit={onSubmit}
      />
    );

    await user.click(screen.getByRole('button', { name: 'Submit' }));

    expect(onSubmit).toHaveBeenCalledWith({ step_1: { name: 'Ada' } });
  });

  it('goes back to the previous step when Previous is clicked', async () => {
    const user = userEvent.setup();

    render(
      <MultiStepForm
        schema={schema}
        draft={{
          id: 'draft_1',
          form_id: 'form_1',
          user_id: 'user_1',
          current_step: 1,
          completed_steps: [0],
          data: { step_1: { name: 'Ada' } },
          created_at: '2026-01-01T00:00:00Z',
          updated_at: '2026-01-01T00:00:00Z',
          last_saved_at: '2026-01-01T00:00:00Z',
        }}
        onSubmit={vi.fn()}
      />
    );

    expect(screen.getByText('Step Two')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Previous' }));

    expect(screen.getByText('Step One')).toBeInTheDocument();
  });

  it('blocks submit when a required field on the last step is missing', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    const requiredLastStepSchema: FormSchema = {
      ...schema,
      steps: [
        schema.steps[0],
        {
          id: 'step_2',
          title: 'Step Two',
          fields: [{ id: 'email', type: 'email', label: 'Email', validation: { required: true } }],
        },
      ],
    };

    render(
      <MultiStepForm
        schema={requiredLastStepSchema}
        draft={{
          id: 'draft_1',
          form_id: 'form_1',
          user_id: 'user_1',
          current_step: 1,
          completed_steps: [0],
          data: { step_1: { name: 'Ada' } },
          created_at: '2026-01-01T00:00:00Z',
          updated_at: '2026-01-01T00:00:00Z',
          last_saved_at: '2026-01-01T00:00:00Z',
        }}
        onSubmit={onSubmit}
      />
    );

    await user.click(screen.getByRole('button', { name: 'Submit' }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByText('Email is required')).toBeInTheDocument();
  });

  it('shows an error and re-enables Submit when onSubmit rejects', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockRejectedValue(new Error('Failed to submit form'));

    render(
      <MultiStepForm
        schema={schema}
        draft={{
          id: 'draft_1',
          form_id: 'form_1',
          user_id: 'user_1',
          current_step: 1,
          completed_steps: [0],
          data: { step_1: { name: 'Ada' } },
          created_at: '2026-01-01T00:00:00Z',
          updated_at: '2026-01-01T00:00:00Z',
          last_saved_at: '2026-01-01T00:00:00Z',
        }}
        onSubmit={onSubmit}
      />
    );

    await user.click(screen.getByRole('button', { name: 'Submit' }));

    expect(await screen.findByText('Failed to submit form')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Submit' })).not.toBeDisabled();
  });

  it('does not let a required field hidden by showIf block Submit', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    const conditional: FormSchema = {
      ...schema,
      steps: [
        schema.steps[0],
        {
          id: 'step_2',
          title: 'Step Two',
          fields: [
            {
              id: 'rush_reason',
              type: 'text',
              label: 'Rush reason',
              validation: { required: true },
              showIf: [{ field: 'step_1.name', operator: 'equals', value: 'Rush' }],
            },
          ],
        },
      ],
    };

    render(
      <MultiStepForm
        schema={conditional}
        draft={{
          id: 'draft_1',
          form_id: 'form_1',
          user_id: 'user_1',
          current_step: 1,
          completed_steps: [0],
          data: { step_1: { name: 'Standard' } },
          created_at: '2026-01-01T00:00:00Z',
          updated_at: '2026-01-01T00:00:00Z',
          last_saved_at: '2026-01-01T00:00:00Z',
        }}
        onSubmit={onSubmit}
      />
    );

    await user.click(screen.getByRole('button', { name: 'Submit' }));

    expect(onSubmit).toHaveBeenCalledWith({ step_1: { name: 'Standard' } });
  });
});
