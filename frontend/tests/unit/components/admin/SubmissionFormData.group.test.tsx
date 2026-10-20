import { describe, it, expect } from 'vitest';
import { render, screen, within } from '@testing-library/react';

import { SubmissionFormData } from '@/components/admin/SubmissionFormData';

const submission = {
  id: 's1',
  confidential_fields: ['die.rows[0].lot'],
  form_data: {
    die: {
      rows: [
        { lot: 'LOT-A', qty: 2 },
        { lot: '', qty: '' },
        { lot: 'LOT-C', qty: 5 },
      ],
    },
  },
} as any;

describe('SubmissionFormData group rows', () => {
  it('renders the group as a table with one column per child', () => {
    render(<SubmissionFormData submission={submission} />);
    const table = screen.getByRole('table', { name: 'rows' });
    const headers = within(table).getAllByRole('columnheader').map((h) => h.textContent);
    expect(headers).toEqual(['lot', 'qty']);
  });

  it('shows one table row per stored non-empty row and never an empty row', () => {
    render(<SubmissionFormData submission={submission} />);
    const table = screen.getByRole('table', { name: 'rows' });
    const body = within(table).getAllByRole('row').slice(1);
    expect(body).toHaveLength(2);
    expect(within(body[0]).getByRole('cell', { name: /LOT-A/ })).toBeInTheDocument();
    expect(within(body[1]).getByRole('cell', { name: /LOT-C/ })).toBeInTheDocument();
  });

  it('badges only the confidential child cells', () => {
    render(<SubmissionFormData submission={submission} />);
    const table = screen.getByRole('table', { name: 'rows' });
    const body = within(table).getAllByRole('row').slice(1);
    expect(within(body[0]).getByRole('cell', { name: /LOT-A/ })).toHaveTextContent('Confidential');
    expect(within(body[1]).getByRole('cell', { name: /LOT-C/ })).not.toHaveTextContent('Confidential');
  });

  it('shows a redacted marker from the server as-is', () => {
    const redacted = {
      ...submission,
      form_data: { die: { rows: [{ lot: '[Confidential]', qty: 1 }] } },
    };
    render(<SubmissionFormData submission={redacted} />);
    expect(screen.getByRole('cell', { name: /\[Confidential\]/ })).toBeInTheDocument();
  });

  it('keeps non-group object values rendered as JSON', () => {
    render(<SubmissionFormData submission={{ id: 's', form_data: { die: { photo: { path: 'p', name: 'x.png' } } } } as any} />);
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(screen.getByText(/"x.png"/)).toBeInTheDocument();
  });
});

describe('SubmissionFormData group toggles', () => {
  it('shows each recorded toggle as Yes or No above the rows and hides the raw toggle key', () => {
    const withToggles = {
      id: 's2',
      form_data: {
        die: {
          rows: [{ lot: 'LOT-A' }],
          rows__toggles: { nowafer: true, same: false },
        },
      },
    } as any;
    render(<SubmissionFormData submission={withToggles} />);
    expect(screen.getByText('nowafer: Yes')).toBeInTheDocument();
    expect(screen.getByText('same: No')).toBeInTheDocument();
    expect(screen.queryByText(/rows toggles/)).not.toBeInTheDocument();
  });

  it('shows the toggle labels the API supplies, and the id for a toggle it has no label for', () => {
    const labelled = {
      id: 's3',
      toggle_labels: { 'die.rows': { nowafer: 'Waive wafer ID' } },
      form_data: { die: { rows: [{ lot: 'LOT-A' }], rows__toggles: { nowafer: true, same: false } } },
    } as any;
    render(<SubmissionFormData submission={labelled} />);
    expect(screen.getByText('Waive wafer ID: Yes')).toBeInTheDocument();
    expect(screen.getByText('same: No')).toBeInTheDocument();
  });

  it('skips a step whose stored value is null when collecting toggles', () => {
    render(<SubmissionFormData submission={{ id: 's4', form_data: { gone: null, die: { rows: [{ lot: 'A' }] } } } as any} />);
    expect(screen.getByRole('table', { name: 'rows' })).toBeInTheDocument();
  });
});
