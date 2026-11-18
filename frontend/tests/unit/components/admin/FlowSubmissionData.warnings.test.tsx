import { describe, it, expect } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { FlowSubmissionData } from '@/components/admin/FlowSubmissionData';
import { SubmissionFormData } from '@/components/admin/SubmissionFormData';
import type { FlowSectionView } from '@/lib/flows/flowSectionsView';
import type { FlowWarning } from '@/lib/flows/validateFlowSubmission';
import type { SubmissionWithUser } from '@/lib/submissions/types';

const sections: FlowSectionView[] = [
  { path: 'start', title: 'Shared start', fields: [] },
  { path: 'build:b1:package', title: 'Package', group: 'Alpha', fields: [] },
];
const warning: FlowWarning = {
  ruleId: 'thin', key: 'package.package_height', severity: 'warning', section: 'build:b1:package',
  message: 'The die are thicker than the package is high.',
  action: { kind: 'addService', service: 'waferPrep', label: 'Add back grinding' },
};

describe('FlowSubmissionData warnings', () => {
  it('lists each warning under its section, without its action', () => {
    render(<FlowSubmissionData sections={sections} warnings={[warning]} />);
    const list = screen.getByRole('list', { name: 'Checks at submit' });
    expect(within(list).getByText(warning.message)).toBeInTheDocument();
    expect(within(list).getByText('Warning:')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Add back grinding' })).not.toBeInTheDocument();
    expect(screen.getAllByRole('list')).toHaveLength(1);
  });

  it('flags a submission with failed review checks at the top', () => {
    const review = { ...warning, ruleId: 'lid', severity: 'review' as const, message: 'Lid too thin' };
    const { rerender } = render(<FlowSubmissionData sections={sections} warnings={[warning, review]} />);
    expect(screen.getByText('Needs QP review')).toBeInTheDocument();
    expect(screen.getByText(/^1 check failed when this build sheet was submitted/)).toBeInTheDocument();
    expect(screen.getByText('Needs QP review:')).toBeInTheDocument();
    rerender(<FlowSubmissionData sections={sections} warnings={[review, { ...review, ruleId: 'other' }]} />);
    expect(screen.getByText(/^2 checks failed/)).toBeInTheDocument();
  });

  it('shows no list or flag without warnings', () => {
    render(<FlowSubmissionData sections={sections} warnings={[warning]} />);
    expect(screen.queryByText('Needs QP review')).not.toBeInTheDocument();
    render(<FlowSubmissionData sections={sections} />);
    expect(screen.getAllByRole('list')).toHaveLength(1);
  });

  it('passes the stored warnings of a flow submission through', () => {
    const submission = { form_data: {}, flow_sections: sections, rule_warnings: [warning] } as unknown as SubmissionWithUser;
    render(<SubmissionFormData submission={submission} />);
    expect(screen.getByText(warning.message)).toBeInTheDocument();
  });
});
