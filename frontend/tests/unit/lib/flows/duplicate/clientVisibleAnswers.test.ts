import { describe, it, expect } from 'vitest';
import { clientVisibleAnswers } from '@/lib/flows/duplicate/clientVisibleAnswers';
import { BUILD_SHEET_FLOW } from '@/lib/flows/buildSheet';
import { testModules, answersWith } from '../fixtures';

const build = (modules: Record<string, unknown>, type = 'standard') =>
  ({ id: 'b_abcdefghij', type, name: 'Build 1', dieArrival: 'tape', modules }) as any;

describe('clientVisibleAnswers', () => {
  it('trims every fixed section to its module fields', () => {
    const answers = answersWith({
      start: { main: { note: 'a', secret: 'x' } },
      furnished: { main: { note: 'b' }, gone: { y: 1 } },
      waferPrep: { main: { note: 'c', qp: 1 } },
      ending: { main: { note: 'd' } },
      services: { waferPrep: true },
    });

    expect(clientVisibleAnswers(BUILD_SHEET_FLOW, testModules(), answers)).toEqual({
      start: { main: { note: 'a' } },
      services: { waferPrep: true },
      furnished: { main: { note: 'b' } },
      waferPrep: { main: { note: 'c' } },
      builds: [],
      ending: { main: { note: 'd' } },
    });
  });

  it('keeps waferPrep null when wafer prep was not ordered', () => {
    const result = clientVisibleAnswers(BUILD_SHEET_FLOW, testModules(), answersWith({}));
    expect(result.waferPrep).toBeNull();
  });

  it('trims build modules by layout and drops keys the build type does not have', () => {
    const answers = answersWith({
      builds: [build({ dieInfo: { main: { note: 'die', qp: 1 } }, flipChip: { main: { note: 'x' } } })],
    });

    const [result] = clientVisibleAnswers(BUILD_SHEET_FLOW, testModules(), answers).builds;

    expect(result).toEqual({ ...answers.builds[0], modules: { dieInfo: { main: { note: 'die' } } } });
  });

  it('empties a section whose module is missing from the given modules', () => {
    const modules = testModules();
    delete modules['shared-start'];
    const answers = answersWith({ start: { main: { note: 'a' } } });

    expect(clientVisibleAnswers(BUILD_SHEET_FLOW, modules, answers).start).toEqual({});
  });
});
