// Regression: a page with two calculated fields (wafer prep's final die size
// X and Y) re-rendered without end, so typed values were lost and the fields
// below could not be used. Each calculated field now writes only a changed
// result, and the page settles.
import { describe, it, expect, vi } from 'vitest';
import { useState } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { FlowPageView } from '@/components/flows/FlowPageView';
import { sameCalculatedValue } from '@/lib/forms/calculatedField';
import type { FlowPage } from '@/lib/flows/pages';
import type { FlowAnswers } from '@/lib/flows/types';
import type { FormField } from '@/lib/forms/types';
import { answersWith } from '../../lib/flows/fixtures';

const units = [{ label: 'um', value: 'um' }];
const length = (id: string, label: string): FormField => ({ id, type: 'unit', label, units });
const dieSize = (id: string, index: string): FormField => ({
  id, type: 'number', label: id,
  calculate: { formula: `dicing.${index} - dicing.street`, dependencies: [`dicing.${index}`, 'dicing.street'], unit: 'um' },
});

const page: FlowPage = {
  key: 'waferPrep', title: 'Wafer prep', group: 'services',
  sections: [{
    path: 'waferPrep', title: 'Wafer prep', module: 'wafer-prep', scope: { start: {}, furnished: {}, waferPrep: null },
    steps: [{
      id: 'dicing', title: 'Dicing',
      fields: [length('x', 'X index'), length('y', 'Y index'), length('street', 'Street width'), dieSize('size_x', 'x'), dieSize('size_y', 'y'),
        { id: 'after', type: 'text', label: 'After' }],
    }],
  }],
};

const um = (value: number) => ({ value, unit: 'um' });

function Harness({ onChange }: { onChange: (next: FlowAnswers) => void }) {
  const [answers, setAnswers] = useState<FlowAnswers>(
    answersWith({ services: { waferPrep: true }, waferPrep: { dicing: { x: um(2840.2), y: um(2840.2), street: um(40) } } }),
  );
  const change = (next: FlowAnswers) => { onChange(next); setAnswers(next); };
  return (
    <FlowPageView page={page} formId="f" answers={answers} onChange={change} saveDraft={{ save: vi.fn(), saving: false }} onDone={vi.fn()}
      isLast={false} submitting={false} showErrors={false} />
  );
}

describe('FlowPageView with two calculated fields', () => {
  it('settles after filling both results, and keeps what the user types', async () => {
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);
    await act(async () => { await new Promise((r) => setTimeout(r, 50)); });
    expect(onChange.mock.calls.length).toBeLessThan(5);
    const last = onChange.mock.lastCall?.[0].waferPrep.dicing;
    expect(last).toMatchObject({ size_x: 2800.2, size_y: 2800.2 });

    fireEvent.change(screen.getByRole('spinbutton', { name: 'Street width value' }), { target: { value: '80' } });
    await act(async () => { await new Promise((r) => setTimeout(r, 50)); });
    expect(onChange.mock.calls.length).toBeLessThan(12);
    expect(screen.getByRole('spinbutton', { name: 'Street width value' })).toHaveValue(80);
    expect(onChange.mock.lastCall?.[0].waferPrep.dicing).toMatchObject({ size_x: 2760.2, size_y: 2760.2 });

    fireEvent.change(screen.getByRole('textbox', { name: 'After' }), { target: { value: 'typed' } });
    expect(screen.getByRole('textbox', { name: 'After' })).toHaveValue('typed');
  });
});

describe('sameCalculatedValue', () => {
  it('compares numbers and unit values', () => {
    expect(sameCalculatedValue(5, 5)).toBe(true);
    expect(sameCalculatedValue(4, 5)).toBe(false);
    expect(sameCalculatedValue(um(5), um(5))).toBe(true);
    expect(sameCalculatedValue({ value: 5, unit: 'mm' }, um(5))).toBe(false);
    expect(sameCalculatedValue(null, um(5))).toBe(false);
    expect(sameCalculatedValue(5, um(5))).toBe(false);
  });
});
