import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FormPreview } from '@/components/dev/FormPreview';
import type { FormStep } from '@/lib/forms/types';

const steps: FormStep[] = [
  {
    id: 'die',
    title: 'Die',
    description: 'About the die',
    fields: [
      {
        id: 'bumped',
        type: 'radio',
        label: 'Bumped?',
        options: [
          { value: 'yes', label: 'Yes' },
          { value: 'no', label: 'No' },
        ],
      },
      {
        id: 'bump_height',
        type: 'text',
        label: 'Bump height',
        showIf: [{ field: 'die.bumped', operator: 'eq', value: 'yes' }],
      },
    ],
  },
  {
    id: 'wafer',
    title: 'Wafer',
    fields: [{ id: 'wafer_size', type: 'text', label: 'Wafer size' }],
    showIf: [{ field: 'die.bumped', operator: 'eq', value: 'yes' }],
  },
];

describe('FormPreview', () => {
  it('explains preview mode and shows every step heading of a module', () => {
    render(<FormPreview formId="m1" steps={[steps[0], { ...steps[1], showIf: undefined }]} />);
    expect(screen.getByText('Preview mode:')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Die' })).toBeInTheDocument();
    expect(screen.getByText('About the die')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Wafer' })).toBeInTheDocument();
  });

  it('keeps answers locally so conditional fields and steps react to them', async () => {
    const user = userEvent.setup();
    render(<FormPreview formId="m1" steps={steps} />);
    expect(screen.queryByLabelText('Bump height')).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Wafer' })).toBeNull();

    await user.click(screen.getByRole('radio', { name: 'Yes' }));

    expect(screen.getByLabelText('Bump height')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Wafer' })).toBeInTheDocument();
  });
});
