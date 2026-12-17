import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'vitest-axe';
import { FlowReviewView } from '@/components/flows/FlowReviewView';
import type { ReviewError } from '@/lib/flows/reviewErrors';
import type { ReviewModel } from '@/lib/flows/reviewView';

const sampleModel: ReviewModel = {
  sections: [
    {
      path: 'start',
      pageKey: 'start',
      title: 'Start',
      fullTitle: 'Start',
      fields: [
        { key: 'start.main.project', label: 'Project', value: { kind: 'text', text: 'Apollo' } },
        { key: 'start.main.notes', label: 'Notes', value: { kind: 'empty' } },
        {
          key: 'start.main.drawing',
          label: 'Drawing',
          value: { kind: 'files', files: [{ path: 'u/f/d.pdf', name: 'd.pdf', size: 1024 }] },
        },
        {
          key: 'start.main.lots',
          label: 'Lots',
          value: { kind: 'group', rows: [{ lot: 'L1', qty: 10 }] },
        },
      ],
    },
    {
      path: 'build:b1:marking',
      pageKey: 'build:b1:dieInfo',
      firstFieldId: 'line1',
      title: 'Marking',
      fullTitle: 'Overmold 1, Marking',
      group: 'Overmold 1',
      fields: [],
    },
  ],
  attachments: [
    {
      key: 'start.main.drawing',
      pageKey: 'start',
      sectionTitle: 'Start',
      fieldId: 'drawing',
      fieldLabel: 'Drawing',
      files: [{ path: 'u/f/d.pdf', name: 'd.pdf', size: 1024 }],
    },
  ],
};

const baseProps = {
  model: sampleModel,
  errors: [] as ReviewError[],
  saveDraft: { save: vi.fn(), saving: false },
  submitting: false,
  onBack: vi.fn(),
  onEdit: vi.fn(),
  onSubmit: vi.fn(),
};

describe('FlowReviewView', () => {
  it('moves focus to the review heading on mount', () => {
    render(<FlowReviewView {...baseProps} />);
    const heading = screen.getByRole('heading', { level: 2, name: 'Review and submit' });
    expect(heading).toHaveAttribute('tabindex', '-1');
    expect(document.activeElement).toBe(heading);
  });

  it('renders active sections, empty values, empty section text, and grouped attachments', () => {
    render(<FlowReviewView {...baseProps} />);
    expect(screen.getByText('Apollo')).toBeInTheDocument();
    expect(screen.getByText('Not provided')).toBeInTheDocument();
    expect(screen.getByText('d.pdf (1 KB)')).toBeInTheDocument();
    expect(screen.getByRole('table', { name: 'Lots' })).toBeInTheDocument();
    expect(screen.getByText('No active questions in this section.')).toBeInTheDocument();
    expect(screen.getByText('Overmold 1')).toBeInTheDocument();
    expect(screen.getByText('d.pdf')).toBeInTheDocument();
  });

  it('renders the empty attachments message when no files are attached', () => {
    render(<FlowReviewView {...baseProps} model={{ sections: [], attachments: [] }} />);
    expect(screen.getByText('No files attached.')).toBeInTheDocument();
  });

  it('calls onEdit for section Edit and attachment Edit buttons', async () => {
    const user = userEvent.setup();
    const onEdit = vi.fn();
    render(<FlowReviewView {...baseProps} onEdit={onEdit} />);

    await user.click(screen.getByRole('button', { name: 'Edit Overmold 1, Marking' }));
    expect(onEdit).toHaveBeenCalledWith('build:b1:dieInfo', 'line1');

    await user.click(screen.getByRole('button', { name: 'Edit Drawing in Start' }));
    expect(onEdit).toHaveBeenCalledWith('start', 'drawing');
  });

  it('renders singular and plural blocking errors and jumps to the target section', async () => {
    const user = userEvent.setup();
    const onEdit = vi.fn();
    const single: ReviewError[] = [
      { key: 'e1', pageKey: 'start', fieldId: 'mode', sectionTitle: 'Start', message: 'Mode is required' },
    ];
    const { rerender } = render(<FlowReviewView {...baseProps} errors={single} onEdit={onEdit} />);
    expect(screen.getByRole('alert')).toHaveTextContent('1 item must be resolved before you submit');
    await user.click(screen.getByRole('button', { name: 'Fix Start: Mode is required' }));
    expect(onEdit).toHaveBeenCalledWith('start', 'mode');

    const plural: ReviewError[] = [
      ...single,
      { key: 'e2', pageKey: null, sectionTitle: 'Build sheet', message: 'Invalid envelope' },
    ];
    rerender(<FlowReviewView {...baseProps} errors={plural} onEdit={onEdit} />);
    expect(screen.getByRole('alert')).toHaveTextContent('2 items must be resolved before you submit');
    expect(screen.getByText('Invalid envelope')).toBeInTheDocument();
  });

  it('shows submitting status and disables Back and Submit while submitting', () => {
    render(<FlowReviewView {...baseProps} submitting />);
    expect(screen.getByRole('status')).toHaveTextContent('Submitting your build sheet...');
    expect(screen.getByRole('button', { name: 'Back' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Submitting...' })).toBeDisabled();
  });

  it('has no axe accessibility violations', async () => {
    const { container } = render(
      <FlowReviewView
        {...baseProps}
        errors={[{ key: 'e1', pageKey: 'start', fieldId: 'mode', sectionTitle: 'Start', message: 'Mode is required' }]}
      />,
    );
    expect((await axe(container)).violations).toEqual([]);
  });
});
