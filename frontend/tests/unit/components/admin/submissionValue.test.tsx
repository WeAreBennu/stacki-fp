import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { isGroupRows, Value } from '@/components/admin/submissionValue';

describe('Value', () => {
  it('reads a list of plain answers as one comma-separated line', () => {
    render(<Value value={['back_grinding', 'dicing', 3, true]} />);
    expect(screen.getByText('back_grinding, dicing, 3, true').tagName).toBe('P');
  });

  it('shows an empty list as a dash', () => {
    render(<Value value={[]} />);
    expect(screen.getByText('-')).toBeInTheDocument();
  });

  it('keeps JSON for objects such as uploaded file refs', () => {
    const { container } = render(<Value value={[{ name: 'map.pdf', path: 'u/1/map.pdf' }]} />);
    expect(container.querySelector('pre')).toHaveTextContent('"name": "map.pdf"');
  });

  it('prints scalars as text', () => {
    render(<Value value={42} />);
    expect(screen.getByText('42')).toBeInTheDocument();
  });
});

describe('isGroupRows', () => {
  it('accepts row objects and rejects file refs and plain lists', () => {
    expect(isGroupRows([{ a: 1 }])).toBe(true);
    expect(isGroupRows([{ path: 'x' }])).toBe(false);
    expect(isGroupRows(['a'])).toBe(false);
    expect(isGroupRows([])).toBe(false);
  });
});
