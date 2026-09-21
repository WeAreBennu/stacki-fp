import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ConversionDisplay } from '@/components/forms/ConversionDisplay';

describe('ConversionDisplay', () => {
  it('renders nothing when there are no conversions', () => {
    const { container } = render(<ConversionDisplay conversions={[]} currentUnit="um" />);
    expect(container).toBeEmptyDOMElement();
  });

  it('lists each conversion with its formatted value and unit label', () => {
    render(
      <ConversionDisplay
        conversions={[
          { unit: 'um', label: 'Microns', formatted: '100' },
          { unit: 'mil', label: 'Mils', formatted: '3.937' },
        ]}
        currentUnit="um"
      />
    );

    expect(screen.getByText('100 Microns')).toBeInTheDocument();
    expect(screen.getByText('3.937 Mils')).toBeInTheDocument();
  });

  it('announces updates via a polite live region', () => {
    render(
      <ConversionDisplay
        conversions={[{ unit: 'um', label: 'Microns', formatted: '100' }]}
        currentUnit="um"
      />
    );

    expect(screen.getByRole('status')).toHaveAttribute('aria-live', 'polite');
  });
});
