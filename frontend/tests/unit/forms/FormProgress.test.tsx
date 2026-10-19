import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { FormProgress } from '@/components/forms/FormProgress';

describe('FormProgress', () => {
  it('exposes the current progress as an accessible progressbar', () => {
    render(<FormProgress currentStep={1} totalSteps={4} />);

    const bar = screen.getByRole('progressbar');
    expect(bar).toHaveAttribute('aria-valuemin', '0');
    expect(bar).toHaveAttribute('aria-valuemax', '4');
    expect(bar).toHaveAttribute('aria-valuenow', '2');
  });

  it('shows a human-readable step count', () => {
    render(<FormProgress currentStep={1} totalSteps={4} />);

    expect(screen.getByText('Step 2 of 4')).toBeInTheDocument();
  });

  it('names the progressbar and gives it a step-based value text', () => {
    render(<FormProgress currentStep={1} totalSteps={4} />);

    const bar = screen.getByRole('progressbar', { name: 'Form progress' });
    expect(bar).toHaveAttribute('aria-valuetext', 'Step 2 of 4');
  });

  it('does not announce the step count as an alert', () => {
    render(<FormProgress currentStep={1} totalSteps={4} />);

    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
