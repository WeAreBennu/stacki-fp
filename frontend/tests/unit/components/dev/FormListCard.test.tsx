import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { FormListCard } from '@/components/dev/FormListCard';
import type { FormSchema } from '@/lib/forms/types';

const schema = (overrides: Partial<FormSchema> = {}): FormSchema => ({
  id: 'f1',
  slug: 'intake',
  name: 'Intake',
  version: 3,
  steps: [],
  created_at: '2026-01-05T12:00:00Z',
  updated_at: '2026-01-05T12:00:00Z',
  created_by: 'me',
  ...overrides,
});

describe('FormListCard created date', () => {
  it('shows a valid created date as YYYY-MM-DD', () => {
    render(<FormListCard schema={schema()} onAssign={vi.fn()} />);
    expect(screen.getByText('2026-01-05')).toBeInTheDocument();
  });

  it('shows an unparseable created date as it came', () => {
    render(<FormListCard schema={schema({ created_at: 'not a date' })} onAssign={vi.fn()} />);
    expect(screen.getByText('not a date')).toBeInTheDocument();
  });
});
