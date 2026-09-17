import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { FormStep } from '@/components/forms/FormStep';
import type { FormStep as FormStepType } from '@/lib/forms/types';

const step: FormStepType = {
  id: 'step_1',
  title: 'Basic Info',
  description: 'Tell us about yourself',
  fields: [{ id: 'name', type: 'text', label: 'Name' }],
};

describe('FormStep', () => {
  it('renders the step title, description, and its fields', () => {
    render(
      <FormStep
        step={step}
        stepData={{}}
        errors={{}}
        onFieldChange={vi.fn()}
        context={{ formData: {}, currentStep: 0 }}
      />
    );

    expect(screen.getByText('Basic Info')).toBeInTheDocument();
    expect(screen.getByText('Tell us about yourself')).toBeInTheDocument();
    expect(screen.getByLabelText('Name')).toBeInTheDocument();
  });

  it('does not render a description paragraph when none is provided', () => {
    const stepWithoutDescription = { ...step, description: undefined };

    render(
      <FormStep
        step={stepWithoutDescription}
        stepData={{}}
        errors={{}}
        onFieldChange={vi.fn()}
        context={{ formData: {}, currentStep: 0 }}
      />
    );

    expect(screen.queryByText('Tell us about yourself')).not.toBeInTheDocument();
  });

  it('hides a field whose showIf condition is not met', () => {
    const stepWithConditionalField: FormStepType = {
      id: 'step_1',
      title: 'Basic Info',
      fields: [
        { id: 'name', type: 'text', label: 'Name' },
        {
          id: 'nickname',
          type: 'text',
          label: 'Nickname',
          showIf: [{ field: 'step_1.has_nickname', operator: 'eq', value: true }],
        },
      ],
    };

    render(
      <FormStep
        step={stepWithConditionalField}
        stepData={{ has_nickname: false }}
        errors={{}}
        onFieldChange={vi.fn()}
        context={{ formData: { step_1: { has_nickname: false } }, currentStep: 0 }}
      />
    );

    expect(screen.getByLabelText('Name')).toBeInTheDocument();
    expect(screen.queryByLabelText('Nickname')).not.toBeInTheDocument();
  });

  it('calls onFieldChange with the field id when a field value changes', async () => {
    const { default: userEvent } = await import('@testing-library/user-event');
    const onFieldChange = vi.fn();

    render(
      <FormStep
        step={step}
        stepData={{}}
        errors={{}}
        onFieldChange={onFieldChange}
        context={{ formData: {}, currentStep: 0 }}
      />
    );

    await userEvent.type(screen.getByLabelText('Name'), 'A');

    expect(onFieldChange).toHaveBeenCalledWith('name', 'A');
  });

  it('passes a field error through to FieldRenderer', () => {
    render(
      <FormStep
        step={step}
        stepData={{}}
        errors={{ name: 'Name is required' }}
        onFieldChange={vi.fn()}
        context={{ formData: {}, currentStep: 0 }}
      />
    );

    expect(screen.getByText('Name is required')).toBeInTheDocument();
  });
});
