import { describe, it, expect } from 'vitest';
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
});
