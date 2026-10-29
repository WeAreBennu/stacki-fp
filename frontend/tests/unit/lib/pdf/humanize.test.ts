import { describe, it, expect } from 'vitest';
import { humanize } from '@/lib/pdf/humanize';

describe('humanize', () => {
  it('replaces underscores with spaces and capitalizes the first letter', () => {
    expect(humanize('purchase_order_number')).toBe('Purchase order number');
  });

  it('leaves an already-plain word capitalized', () => {
    expect(humanize('notes')).toBe('Notes');
  });
});
