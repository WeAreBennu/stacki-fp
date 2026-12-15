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

  it('drops an answer left over from when its field had another type', () => {
    const options = [{ value: 'waffle', label: 'Waffle pak' }, { value: 'yes', label: 'Yes' }];
    const changed = [{
      id: 'pick', title: 'Pick', fields: [
        { id: 'place', type: 'checkbox', label: 'Place', options },
        { id: 'one', type: 'radio', label: 'One', options },
        { id: 'pin1', type: 'pin1_orientation', label: 'Pin 1' },
        { id: 'extra', type: 'group', label: 'Extra', allowUnsure: true, children: [] },
      ],
    }] as any;
    const pin1 = { corner: 'top_left', rotation: '90' };

    expect(keepKnownAnswers(changed, { pick: { place: 'yes', one: ['yes'], pin1: 'upper left' } })).toEqual({});
    const current = { pick: { place: ['waffle'], one: 'yes', pin1, extra: [] } };
    expect(keepKnownAnswers(changed, current)).toEqual(current);
    expect(keepKnownAnswers(changed, { pick: { place: '', pin1: null } })).toEqual({ pick: { place: '', pin1: null } });
  });

  it('does not change its input', () => {
    const data = { die: { pad: 4, extra: 1 } };
    keepKnownAnswers(steps, data);
    expect(data).toEqual({ die: { pad: 4, extra: 1 } });
  });
});
