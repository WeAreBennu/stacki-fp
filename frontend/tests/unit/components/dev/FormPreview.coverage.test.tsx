import { describe, it, expect, vi } from 'vitest';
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

  it('reads flow-scoped references as unanswered, without warnings, as on a fresh build sheet', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const scoped: FormStep[] = [{
      id: 'pkg',
      title: 'Package',
      fields: [
        { id: 'standard_only', type: 'text', label: 'Standard only', showIf: [{ field: 'build.meta.type', operator: 'eq', value: 'standard' }] },
        { id: 'from_wafer', type: 'text', label: 'From wafer prep', showIf: [{ field: 'build.meta.dieFrom', operator: 'eq', value: 'wafer_prep' }] },
        { id: 'with_contact', type: 'text', label: 'With contact', showIf: [{ field: 'start.contacts.email', operator: 'eq', value: 'a@b.c' }] },
        { id: 'with_package', type: 'text', label: 'With package', showIf: [{ field: 'build.package.package.assembly_type', operator: 'eq', value: 'smt' }] },
        { id: 'always', type: 'text', label: 'Always' },
      ],
    }];
    render(<FormPreview formId="m1" steps={scoped} />);

    expect(screen.getByLabelText('Always')).toBeInTheDocument();
    for (const label of ['Standard only', 'From wafer prep', 'With contact', 'With package']) {
      expect(screen.queryByLabelText(label)).toBeNull();
    }
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });
});
