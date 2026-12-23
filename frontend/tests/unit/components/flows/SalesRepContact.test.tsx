import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { SalesRepContact } from '@/components/flows/SalesRepContact';

it('sends anyone with a non-standard process to their sales rep first', () => {
  render(<SalesRepContact />);
  expect(screen.getByRole('complementary', { name: 'Sales rep contact' })).toHaveTextContent(
    'Need a non-standard process? Contact your sales rep before you start.',
  );
});
