import { describe, it, expect } from 'vitest';
import { flowSectionsView } from '@/lib/flows/flowSectionsView';
import { emptyAnswers } from '@/lib/flows/answers';
import { BUILD_SHEET_FLOW } from '@/lib/flows/buildSheet';
import type { ModuleSchemas } from '@/lib/flows/types';
import { testModules } from './fixtures';

const modules: ModuleSchemas = {
  ...testModules(),
  'shared-start': {
    slug: 'shared-start', name: 'Start', revision: 1,
    steps: [{ id: 'die', title: 'Die', fields: [
      { id: 'pad', type: 'number', label: 'Pad opening', allowUnsure: true },
      { id: 'note', type: 'info', label: 'About pads' },
    ] }],
  },
};

describe('flowSectionsView "not sure" answers (#122)', () => {
  it('shows an unsure answer as such and leaves info blocks out', () => {
    const answers = { ...emptyAnswers(), start: { die: { pad__unsure: true } } };
    const start = flowSectionsView(BUILD_SHEET_FLOW, modules, answers).find((s) => s.path === 'start');
    expect(start?.fields).toEqual([{ key: 'start.die.pad', label: 'Pad opening', value: 'Not sure, QP to help' }]);
  });
});
