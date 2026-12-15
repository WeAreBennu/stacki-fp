import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

import { SubmissionFormData } from '@/components/admin/SubmissionFormData';
import { testModules } from '../../lib/flows/fixtures';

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

  it('renders an editable flow section when editable with its modules loaded (#251)', () => {
    const submission = {
      id: 's1',
      form_data: { start: { main: { note: 'raw' } }, services: { waferPrep: false }, furnished: {}, waferPrep: null, builds: [], ending: {} },
      flow_sections: [
        { path: 'start', title: 'Shared start', fields: [{ key: 'start.main.note', label: 'Note', value: 'raw' }] },
      ],
      flow_edit_modules: testModules(),
    } as any;

    render(<SubmissionFormData submission={submission} editable onAnswersChange={vi.fn()} />);
    expect(screen.getAllByLabelText(/^Note/)[0]).toHaveValue('raw');
  });

  it('falls back to the read-only flow view when editable but the modules have not loaded', () => {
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

  it('stays read-only while the sections of a flow submission are missing, even with a form schema (#251)', () => {
    const submission = { id: 's1', module_revisions: { 'shared-start': 1 }, form_data: { start: { main: 'raw' } } } as any;
    const schema = { id: 'f1', steps: [{ id: 'start', title: 'Start', fields: [{ id: 'main', type: 'text', label: 'Main' }] }] } as any;
    render(<SubmissionFormData submission={submission} editable schema={schema} />);
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });
});
