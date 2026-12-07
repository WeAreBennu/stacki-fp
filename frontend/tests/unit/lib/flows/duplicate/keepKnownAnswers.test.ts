import { describe, it, expect } from 'vitest';
import { keepKnownAnswers } from '@/lib/flows/duplicate/keepKnownAnswers';

const steps = [
  { id: 'die', title: 'Die', fields: [{ id: 'pad', type: 'number', label: 'Pad' }] },
] as any;

describe('keepKnownAnswers', () => {
  it('keeps known fields and drops unknown fields and steps', () => {
    const data = { die: { pad: 4, qp_check: 'ok' }, review: { signed: 'QP' } };

    expect(keepKnownAnswers(steps, data)).toEqual({ die: { pad: 4 } });
  });

  it('drops a step left with no known fields', () => {
    expect(keepKnownAnswers(steps, { die: { gone: 1 } })).toEqual({});
  });

  it('does not change its input', () => {
    const data = { die: { pad: 4, extra: 1 } };
    keepKnownAnswers(steps, data);
    expect(data).toEqual({ die: { pad: 4, extra: 1 } });
  });
});
