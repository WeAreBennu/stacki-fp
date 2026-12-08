import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

import { SubmissionFormData } from '@/components/admin/SubmissionFormData';

describe('SubmissionFormData with flow sections', () => {
  it('renders the flow sections instead of the raw form data when present', () => {
    const submission = {
      id: 's1',
      form_data: { start: { main: { note: 'raw' } } },
      flow_sections: [
        { path: 'start', title: 'Shared start', fields: [{ key: 'start.main.note', label: 'Note', value: 'Hi' }] },
      ],
    } as any;
    render(<SubmissionFormData submission={submission} />);
    expect(screen.getByRole('heading', { level: 4, name: 'Shared start' })).toBeInTheDocument();
    expect(screen.getByText('Hi')).toBeInTheDocument();
    expect(screen.queryByText('raw')).not.toBeInTheDocument();
  });

  it('renders an editable flow section when editable with edit sections loaded (#251)', () => {
    const submission = {
      id: 's1',
      form_data: { start: { main: { note: 'raw' } }, services: { waferPrep: false }, furnished: {}, waferPrep: null, builds: [], ending: {} },
      flow_sections: [
        { path: 'start', title: 'Shared start', fields: [{ key: 'start.main.note', label: 'Note', value: 'raw' }] },
      ],
      flow_edit_sections: [
        {
          path: 'start',
          title: 'Shared start',
          module: 'shared-start',
          steps: [{ id: 'main', title: 'Main', fields: [{ id: 'note', type: 'text', label: 'Note' }] }],
          scope: { start: {}, furnished: {}, waferPrep: null },
        },
      ],
    } as any;

    render(<SubmissionFormData submission={submission} editable onAnswersChange={vi.fn()} />);
    expect(screen.getByLabelText('Note')).toHaveValue('raw');
  });

  it('falls back to the read-only flow view when editable but edit sections have not loaded', () => {
    const submission = {
      id: 's1',
      form_data: { start: { main: { note: 'raw' } } },
      flow_sections: [
        { path: 'start', title: 'Shared start', fields: [{ key: 'start.main.note', label: 'Note', value: 'Hi' }] },
      ],
    } as any;
    render(<SubmissionFormData submission={submission} editable onAnswersChange={vi.fn()} />);
    expect(screen.getByText('Hi')).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });
});
