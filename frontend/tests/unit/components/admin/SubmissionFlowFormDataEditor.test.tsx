// Editable flow (build sheet) form data (#251): every section's real fields
// become inputs, through the same StepFields the client-facing wizard uses.

import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';

import { SubmissionFlowFormDataEditor } from '@/components/admin/SubmissionFlowFormDataEditor';
import type { Section } from '@/lib/flows/types';

const sections: Section[] = [
  {
    path: 'start',
    title: 'Start',
    module: 'shared-start',
    steps: [
      {
        id: 'contacts',
        title: 'Contacts',
        fields: [{ id: 'company_name', type: 'text', label: 'Company' }],
      },
    ],
    scope: { start: {}, furnished: {}, waferPrep: null },
  },
];

const submission = {
  id: 's1',
  form_data: {
    start: { contacts: { company_name: 'Acme' } },
    services: { waferPrep: false },
    furnished: {},
    waferPrep: null,
    builds: [],
    ending: {},
  },
} as any;

describe('SubmissionFlowFormDataEditor', () => {
  it('renders a step field as an input and reports edits through onAnswersChange', () => {
    const onAnswersChange = vi.fn();
    render(<SubmissionFlowFormDataEditor submission={submission} sections={sections} onAnswersChange={onAnswersChange} />);

    const input = screen.getByLabelText('Company') as HTMLInputElement;
    expect(input).toHaveValue('Acme');

    fireEvent.change(input, { target: { value: 'Acme Edited' } });
    expect(onAnswersChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ start: { contacts: { company_name: 'Acme Edited' } } })
    );
  });

  it('labels a build section step with the build name', () => {
    const buildSections: Section[] = [
      {
        path: 'build:b1:backgrind',
        title: 'Back grind',
        module: 'backgrind',
        build: { id: 'b1', name: 'Build 1' },
        steps: [{ id: 'step', title: 'Settings', fields: [{ id: 'note', type: 'text', label: 'Note' }] }],
        scope: { start: {}, furnished: {}, waferPrep: null },
      },
    ];
    const withBuild = {
      ...submission,
      form_data: { ...submission.form_data, builds: [{ id: 'b1', type: 'standard', name: 'Build 1', dieArrival: null, modules: {} }] },
    };

    render(<SubmissionFlowFormDataEditor submission={withBuild} sections={buildSections} onAnswersChange={vi.fn()} />);
    expect(screen.getByText('Build 1: Settings')).toBeInTheDocument();
  });

  it('renders nothing for a section with no steps, such as services', () => {
    const servicesOnly: Section[] = [
      { path: 'services', title: 'Services and builds', module: null, steps: [], scope: { start: {}, furnished: {}, waferPrep: null } },
    ];
    const { container } = render(
      <SubmissionFlowFormDataEditor submission={submission} sections={servicesOnly} onAnswersChange={vi.fn()} />
    );
    expect(container.querySelector('input')).not.toBeInTheDocument();
  });
});
