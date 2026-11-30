// Tests for migrateFlowAnswers.
import { describe, it, expect } from 'vitest';
import { BUILD_SHEET_FLOW } from '@/lib/flows/buildSheet';
import { FLOW_MIGRATIONS, migrateFlowAnswers } from '@/lib/flows/migrateFlowAnswers';

describe('migrateFlowAnswers', () => {
  it('returns the input unchanged when versions are equal', () => {
    const input = { a: 1 };
    expect(migrateFlowAnswers(input, BUILD_SHEET_FLOW.version)).toBe(input);
  });

  it('migrates version 1 drafts to version 2 (#250)', () => {
    expect(Object.keys(FLOW_MIGRATIONS)).toEqual(['1']);
    expect(BUILD_SHEET_FLOW.version).toBe(2);
  });

  it('applies each registry step in order from `from` up to `to`', () => {
    const registry = {
      1: (a: unknown) => [...(a as string[]), 'one'],
      2: (a: unknown) => [...(a as string[]), 'two'],
    };
    expect(migrateFlowAnswers([], 1, 3, registry)).toEqual(['one', 'two']);
  });

  it('throws when a step is missing', () => {
    expect(() => migrateFlowAnswers({}, 1, 2, {})).toThrow('No flow migration from version 1');
  });

  it('throws on a downgrade', () => {
    expect(() => migrateFlowAnswers({}, 3, 1, {})).toThrow('No flow migration from version 3');
  });
});
