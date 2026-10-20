import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FormDemo } from '@/components/forms/FormDemo';
import { exampleBuildSheetSchema } from '@/lib/forms/exampleSchema';

const received: { schema?: unknown; autoSaveInterval?: number } = {};

// MultiStepForm has its own tests; this stand-in records what FormDemo
// passes to it and submits fixed data.
vi.mock('@/components/forms/MultiStepForm', () => ({
  MultiStepForm: ({ schema, onSubmit, autoSaveInterval }: any) => {
    received.schema = schema;
    received.autoSaveInterval = autoSaveInterval;
    return (
      <button onClick={() => onSubmit({ step_1_service_selection: { company_name: 'Acme' } })}>
        Submit demo
      </button>
    );
  },
}));

describe('FormDemo', () => {
  it('renders the example build sheet schema with a 30 second autosave', () => {
    render(<FormDemo />);

    expect(screen.getByRole('heading', { name: 'Demo Features:' })).toBeInTheDocument();
    expect(received.schema).toBe(exampleBuildSheetSchema);
    expect(received.autoSaveInterval).toBe(30000);
    expect(exampleBuildSheetSchema.slug).toBe('build-sheet-form');
    expect(exampleBuildSheetSchema.steps.length).toBeGreaterThan(0);
  });

  it('shows the submitted data after submit and starts over on request', async () => {
    const user = userEvent.setup();
    render(<FormDemo />);

    await user.click(screen.getByRole('button', { name: 'Submit demo' }));

    expect(screen.getByText('Form submitted successfully!')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Submitted Data' })).toBeInTheDocument();
    expect(screen.getByText(/"company_name": "Acme"/)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Start New Form' }));

    expect(screen.queryByText('Form submitted successfully!')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Submit demo' })).toBeInTheDocument();
  });
});
