import { describe, it, expect } from 'vitest';
import { knownFieldKeys } from '@/lib/forms/knownFieldKeys';
import { toggleKeyOf } from '@/lib/forms/groupToggles';
import { unsureKeyOf } from '@/lib/forms/unsure';

describe('knownFieldKeys', () => {
  it('lists fields, group toggles and unsure choices, but not info blocks', () => {
    const keys = knownFieldKeys([
      {
        id: 's1',
        title: 'One',
        fields: [
          { id: 'a', type: 'text', label: 'A' },
          { id: 'g', type: 'group', label: 'G', fields: [] },
          { id: 'u', type: 'number', label: 'U', allowUnsure: true },
          { id: 'i', type: 'info', label: 'I' },
        ],
      },
    ] as any);

    expect([...keys].sort()).toEqual(
      ['s1.a', 's1.g', `s1.${toggleKeyOf('g')}`, 's1.u', `s1.${unsureKeyOf('u')}`].sort(),
    );
  });
});
