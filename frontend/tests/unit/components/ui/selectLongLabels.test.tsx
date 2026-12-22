// Long option labels (wire sizes) must wrap: jsdom has no layout, so this pins
// the classes that decide it. A label cut to one line hides the pad size.
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const label = 'Gold Wire 1.0 mil (Die Bond Pad Size: >50 microns)';

describe('Select with a long label', () => {
  it('wraps the label in the closed control and in the open list', () => {
    render(
      <Select items={[{ value: 'a', label }]} value="a" open>
        <SelectTrigger><SelectValue /></SelectTrigger>
        <SelectContent><SelectItem value="a">{label}</SelectItem></SelectContent>
      </Select>,
    );
    const trigger = document.querySelector('[data-slot="select-trigger"]')!;
    expect(trigger).toHaveTextContent(label);
    expect(trigger.className).not.toMatch(/whitespace-nowrap|line-clamp-1|data-\[size=default\]:h-9/);
    // The list may be wider than a narrow closed control, never narrower.
    const popup = document.querySelector('[data-slot="select-content"]')!;
    expect(popup).toHaveClass('min-w-(--anchor-width)', 'max-w-(--available-width)');
    expect(popup).not.toHaveClass('w-(--anchor-width)');
    const option = screen.getByRole('option', { name: label, hidden: true });
    expect(option.innerHTML).not.toContain('whitespace-nowrap');
  });
});
