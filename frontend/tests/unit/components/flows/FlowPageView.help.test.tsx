// #122: a build sheet page shows a step's section help under its title.
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { FlowPageView } from '@/components/flows/FlowPageView';
import type { FlowPage } from '@/lib/flows/pages';
import { answersWith } from '../../lib/flows/fixtures';

const page: FlowPage = {
  key: 'waferPrep', title: 'Wafer prep', group: 'services',
  sections: [{
    path: 'waferPrep', title: 'Wafer prep', module: 'wafer-prep', scope: { start: {}, furnished: {}, waferPrep: null },
    steps: [{
      id: 'dicing', title: 'Dicing', description: 'Saw settings',
      help: { text: 'Street width is the saw cut.', image: { src: 'data:image/png;base64,iVBORw0KGgo=', alt: 'Street width diagram' } },
      fields: [{ id: 'note', type: 'text', label: 'Note' }],
    }],
  }],
};

describe('FlowPageView section help', () => {
  it('shows the step help with its image', () => {
    render(
      <FlowPageView page={page} formId="f" answers={answersWith({ services: { waferPrep: true }, waferPrep: {} })}
        onChange={vi.fn()} saveDraft={{ save: vi.fn(), saving: false }} onDone={vi.fn()} isLast={false} submitting={false} showErrors={false} />,
    );
    expect(screen.getByText('Street width is the saw cut.')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Street width diagram' })).toBeInTheDocument();
  });
});
