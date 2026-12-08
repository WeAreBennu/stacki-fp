import { describe, it, expect } from 'vitest';
import { flowEditSectionsOf } from '@/lib/submissions/staffFlowEditSections';
import { emptyAnswers } from '@/lib/flows/answers';
import { testModules } from '../flows/fixtures';

describe('flowEditSectionsOf', () => {
  it('resolves the flow into sections with their real step/field definitions', () => {
    const sections = flowEditSectionsOf(testModules(), emptyAnswers());
    const start = sections.find((s) => s.path === 'start');
    expect(start?.steps[0].fields[0].id).toBe('note');
  });
});
