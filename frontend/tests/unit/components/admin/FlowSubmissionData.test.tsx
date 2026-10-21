import { describe, it, expect } from 'vitest';
import { render, screen, within } from '@testing-library/react';

import { FlowSubmissionData } from '@/components/admin/FlowSubmissionData';
import type { FlowSectionView } from '@/lib/flows/flowSectionsView';

const sections: FlowSectionView[] = [
  {
    path: 'start',
    title: 'Shared start',
    fields: [{ key: 'start.main.note', label: 'Note', value: 'Hello' }],
  },
  {
    path: 'build:b1:dieInfo',
    title: 'Die Info',
    group: 'Alpha',
    fields: [
      { key: 'k.rows', label: 'Rows', value: [{ lot: 'LOT-A' }] },
      { key: 'k.photo', label: 'Photo', value: { a: 1 } },
    ],
  },
  {
    path: 'build:b1:package',
    title: 'Package',
    group: 'Alpha',
    fields: [{ key: 'k.pkg', label: 'Pkg', value: 'Yes' }],
  },
];

describe('FlowSubmissionData', () => {
  it('renders each group heading once and each section as a heading', () => {
    render(<FlowSubmissionData sections={sections} />);
    const h3 = screen.getAllByRole('heading', { level: 3 });
    expect(h3.map((h) => h.textContent)).toEqual(['Alpha']);
    const h4 = screen.getAllByRole('heading', { level: 4 });
    expect(h4.map((h) => h.textContent)).toEqual(['Shared start', 'Die Info', 'Package']);
  });

  it('renders labels as dt and values as dd', () => {
    const { container } = render(<FlowSubmissionData sections={sections} />);
    const terms = Array.from(container.querySelectorAll('dt')).map((t) => t.textContent);
    expect(terms).toEqual(['Note', 'Rows', 'Photo', 'Pkg']);
    expect(container.querySelector('dd')?.textContent).toBe('Hello');
  });

  it('renders group rows as a table and other objects as JSON', () => {
    render(<FlowSubmissionData sections={sections} />);
    const table = screen.getByRole('table', { name: 'Rows' });
    expect(within(table).getByRole('cell', { name: /LOT-A/ })).toBeInTheDocument();
    expect(screen.getByText(/"a": 1/)).toBeInTheDocument();
  });
});
