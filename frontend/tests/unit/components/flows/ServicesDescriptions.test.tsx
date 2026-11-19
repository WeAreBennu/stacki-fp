// #200: each service on the start page has a one-line description, tied to
// its checkbox for screen readers.
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { axe } from 'vitest-axe';
import { ServicesStep } from '@/components/flows/ServicesStep';
import { BUILD_TYPE_DESCRIPTIONS, WAFER_PREP_DESCRIPTION } from '@/lib/flows/serviceDescriptions';
import { answersWith } from '../../lib/flows/fixtures';

describe('service descriptions', () => {
  it('describes wafer prep and every build type', async () => {
    const { container } = render(
      <ServicesStep answers={answersWith({})} errors={{}} confirm={vi.fn()} onChange={vi.fn()} />,
    );
    expect(screen.getByRole('checkbox', { name: 'Wafer prep' })).toHaveAccessibleDescription(WAFER_PREP_DESCRIPTION);
    expect(screen.getByRole('checkbox', { name: 'Standard assembly' })).toHaveAccessibleDescription(BUILD_TYPE_DESCRIPTIONS.standard);
    expect(screen.getByRole('checkbox', { name: 'Overmold' })).toHaveAccessibleDescription(BUILD_TYPE_DESCRIPTIONS.overmold);
    expect(screen.getByRole('checkbox', { name: 'BGA / Flip chip / COB' })).toHaveAccessibleDescription(BUILD_TYPE_DESCRIPTIONS.bgaFcCob);
    expect((await axe(container)).violations).toEqual([]);
  });
});
