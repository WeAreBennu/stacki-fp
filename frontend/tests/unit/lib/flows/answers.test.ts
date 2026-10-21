// Tests for the order-shaped answer envelope helpers.
import { describe, it, expect } from 'vitest';
import {
  emptyAnswers,
  hasAnswers,
  parseBuildPath,
  sectionData,
  setSectionData,
} from '@/lib/flows/answers';
import type { Build, FlowAnswers, SectionPath } from '@/lib/flows/types';

const build = (id: string, modules: Build['modules'] = {}): Build => ({
  id,
  type: 'standard',
  name: `Build ${id}`,
  dieArrival: null,
  modules,
});

const withBuilds = (...builds: Build[]): FlowAnswers => ({ ...emptyAnswers(), builds });

describe('emptyAnswers', () => {
  it('returns the empty envelope', () => {
    expect(emptyAnswers()).toEqual({
      start: {},
      services: { waferPrep: false },
      furnished: {},
      waferPrep: null,
      builds: [],
      ending: {},
    });
  });

  it('returns a fresh object each call', () => {
    expect(emptyAnswers()).not.toBe(emptyAnswers());
  });
});

describe('hasAnswers', () => {
  it('is false for missing data', () => {
    expect(hasAnswers(null)).toBe(false);
    expect(hasAnswers(undefined)).toBe(false);
  });

  it('is false when every value is blank', () => {
    expect(
      hasAnswers({
        step: { a: undefined, b: null, c: '', d: [] },
        other: {},
      }),
    ).toBe(false);
  });

  it('is true when any value is set', () => {
    expect(hasAnswers({ step: { a: '', b: 'x' } })).toBe(true);
    expect(hasAnswers({ step: { a: ['x'] } })).toBe(true);
    expect(hasAnswers({ step: { a: 0 } })).toBe(true);
    expect(hasAnswers({ step: { a: false } })).toBe(true);
  });
});

describe('parseBuildPath', () => {
  it('splits a build path into id and key', () => {
    expect(parseBuildPath('build:b_abc:dieInfo')).toEqual({ buildId: 'b_abc', key: 'dieInfo' });
  });

  it('returns null for fixed section paths', () => {
    expect(parseBuildPath('start')).toBeNull();
    expect(parseBuildPath('services')).toBeNull();
  });

  it('returns null when the build path has no key', () => {
    expect(parseBuildPath('build:b_abc' as SectionPath)).toBeNull();
  });
});

describe('sectionData', () => {
  it('returns an empty object for services', () => {
    expect(sectionData(emptyAnswers(), 'services')).toEqual({});
  });

  it('reads start, furnished and ending', () => {
    const answers = {
      ...emptyAnswers(),
      start: { s: { a: 1 } },
      furnished: { f: { b: 2 } },
      ending: { e: { c: 3 } },
    };
    expect(sectionData(answers, 'start')).toEqual({ s: { a: 1 } });
    expect(sectionData(answers, 'furnished')).toEqual({ f: { b: 2 } });
    expect(sectionData(answers, 'ending')).toEqual({ e: { c: 3 } });
  });

  it('returns an empty object when waferPrep is null', () => {
    expect(sectionData(emptyAnswers(), 'waferPrep')).toEqual({});
  });

  it('returns waferPrep data when set', () => {
    const answers = { ...emptyAnswers(), waferPrep: { w: { x: 1 } } };
    expect(sectionData(answers, 'waferPrep')).toEqual({ w: { x: 1 } });
  });

  it('reads a build module key', () => {
    const answers = withBuilds(build('b_1', { dieInfo: { d: { size: '2' } } }));
    expect(sectionData(answers, 'build:b_1:dieInfo')).toEqual({ d: { size: '2' } });
  });

  it('returns an empty object for a missing build or key', () => {
    const answers = withBuilds(build('b_1'));
    expect(sectionData(answers, 'build:b_9:dieInfo')).toEqual({});
    expect(sectionData(answers, 'build:b_1:dieInfo')).toEqual({});
  });

  it('returns an empty object for an unrecognised path', () => {
    expect(sectionData(emptyAnswers(), 'nope' as SectionPath)).toEqual({});
  });
});

describe('setSectionData', () => {
  it('returns the same object for services', () => {
    const answers = emptyAnswers();
    expect(setSectionData(answers, 'services', { a: {} })).toBe(answers);
  });

  it('sets start, furnished and ending without mutating the input', () => {
    const answers = emptyAnswers();
    const snapshot = structuredClone(answers);
    const data = { s: { a: 1 } };
    expect(setSectionData(answers, 'start', data).start).toEqual(data);
    expect(setSectionData(answers, 'furnished', data).furnished).toEqual(data);
    expect(setSectionData(answers, 'ending', data).ending).toEqual(data);
    expect(answers).toEqual(snapshot);
  });

  it('sets waferPrep from null', () => {
    const answers = emptyAnswers();
    const next = setSectionData(answers, 'waferPrep', { w: { x: 1 } });
    expect(next.waferPrep).toEqual({ w: { x: 1 } });
    expect(answers.waferPrep).toBeNull();
  });

  it('sets a build module key and leaves other builds alone', () => {
    const first = build('b_1');
    const second = build('b_2');
    const answers = withBuilds(first, second);
    const next = setSectionData(answers, 'build:b_2:dieInfo', { d: { size: '2' } });
    expect(next.builds[0]).toBe(first);
    expect(next.builds[1].modules.dieInfo).toEqual({ d: { size: '2' } });
    expect(second.modules).toEqual({});
  });

  it('returns the input unchanged for an unknown build id', () => {
    const answers = withBuilds(build('b_1'));
    expect(setSectionData(answers, 'build:b_9:dieInfo', {})).toBe(answers);
  });

  it('returns the input unchanged for an unrecognised path', () => {
    const answers = emptyAnswers();
    expect(setSectionData(answers, 'nope' as SectionPath, {})).toBe(answers);
  });

  it('round trips through sectionData', () => {
    const data = { d: { size: '2' } };
    const answers = setSectionData(withBuilds(build('b_1')), 'build:b_1:dieInfo', data);
    expect(sectionData(answers, 'build:b_1:dieInfo')).toEqual(data);
  });
});
