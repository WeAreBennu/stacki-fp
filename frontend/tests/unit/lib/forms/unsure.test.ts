import { describe, it, expect } from 'vitest';
import { isUnsure, unsureKeyOf, unsureMessage } from '@/lib/forms/unsure';

describe('unsure answers', () => {
  it('keys the choice beside the field', () => {
    expect(unsureKeyOf('pad')).toBe('pad__unsure');
  });

  it('counts only when the field allows it and the flag is true', () => {
    expect(isUnsure({ id: 'pad', allowUnsure: true }, { pad__unsure: true })).toBe(true);
    expect(isUnsure({ id: 'pad', allowUnsure: true }, { pad__unsure: 'yes' })).toBe(false);
    expect(isUnsure({ id: 'pad' }, { pad__unsure: true })).toBe(false);
    expect(isUnsure({ id: 'pad', allowUnsure: true }, undefined)).toBe(false);
  });

  it('says the client asks QP for help', () => {
    expect(unsureMessage('Pad opening')).toBe('Pad opening: the client is not sure and asks QP for help.');
  });
});
