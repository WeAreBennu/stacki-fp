// Tests for build operations over the order-shaped answer envelope.
import { describe, it, expect } from 'vitest';
import { emptyAnswers } from '@/lib/flows/answers';
import {
  addBuild,
  buildHasAnswers,
  buildNameError,
  dieFromOf,
  needsConfirmToDisableWaferPrep,
  newBuildId,
  removeBuild,
  removeBuildsOfType,
  renameBuild,
  setDieArrival,
  setWaferPrep,
} from '@/lib/flows/builds';
import type { Build, FlowAnswers } from '@/lib/flows/types';

const seeded = (values: number[]) => {
  let i = 0;
  return () => values[i++ % values.length];
};

const build = (overrides: Partial<Build> = {}): Build => ({
  id: 'b_1',
  type: 'standard',
  name: 'Build',
  dieArrival: null,
  modules: {},
  ...overrides,
});

const withBuilds = (...builds: Build[]): FlowAnswers => ({ ...emptyAnswers(), builds });

describe('newBuildId', () => {
  it('returns b_ followed by 10 base36 characters', () => {
    expect(newBuildId()).toMatch(/^b_[a-z0-9]{10}$/);
  });

  it('builds characters from the random source', () => {
    expect(newBuildId(() => 0)).toBe('b_aaaaaaaaaa');
    expect(newBuildId(() => 0.999)).toBe('b_9999999999');
  });

  it('produces different ids across calls', () => {
    expect(newBuildId()).not.toBe(newBuildId());
  });
});

describe('dieFromOf', () => {
  it('is wafer_prep when the die arrives from wafer prep', () => {
    expect(dieFromOf({ dieArrival: 'wafer_prep' })).toBe('wafer_prep');
  });

  it('is client for any other arrival or none', () => {
    expect(dieFromOf({ dieArrival: 'tape' })).toBe('client');
    expect(dieFromOf({ dieArrival: null })).toBe('client');
  });
});

describe('addBuild', () => {
  it('names the first build of a type with number 1', () => {
    const next = addBuild(emptyAnswers(), 'standard', () => 0);
    expect(next.builds).toHaveLength(1);
    expect(next.builds[0]).toEqual({
      id: 'b_aaaaaaaaaa',
      type: 'standard',
      name: 'Standard assembly 1',
      dieArrival: null,
      modules: {},
    });
  });

  it('numbers two standard builds 1 and 2', () => {
    const once = addBuild(emptyAnswers(), 'standard');
    const twice = addBuild(once, 'standard');
    expect(twice.builds.map((b) => b.name)).toEqual(['Standard assembly 1', 'Standard assembly 2']);
  });

  it('reuses the lowest free number after a removal', () => {
    const twice = addBuild(addBuild(emptyAnswers(), 'standard'), 'standard');
    const removed = removeBuild(twice, twice.builds[0].id);
    expect(addBuild(removed, 'standard').builds.at(-1)?.name).toBe('Standard assembly 1');
  });

  it('counts names across all build types, case-insensitively', () => {
    const answers = withBuilds(build({ name: 'overmold 1  ' }));
    expect(addBuild(answers, 'overmold').builds.at(-1)?.name).toBe('Overmold 2');
  });

  it('gives each build a distinct id', () => {
    const first = addBuild(emptyAnswers(), 'overmold');
    const second = addBuild(first, 'overmold');
    expect(second.builds[0].id).not.toBe(second.builds[1].id);
  });

  it('defaults to Math.random for the id', () => {
    const next = addBuild(emptyAnswers(), 'bgaFcCob');
    expect(next.builds[0].id).toMatch(/^b_[a-z0-9]{10}$/);
  });

  it('throws at the 10 build limit', () => {
    const full = withBuilds(...Array.from({ length: 10 }, (_, i) => build({ id: `b_${i}` })));
    expect(() => addBuild(full, 'standard')).toThrow('At most 10 builds per order');
  });

  it('does not mutate the input', () => {
    const answers = emptyAnswers();
    const snapshot = structuredClone(answers);
    addBuild(answers, 'standard', seeded([0.5]));
    expect(answers).toEqual(snapshot);
  });
});

describe('removeBuild and removeBuildsOfType', () => {
  it('removes one build by id', () => {
    const answers = withBuilds(build({ id: 'b_1' }), build({ id: 'b_2' }));
    expect(removeBuild(answers, 'b_1').builds.map((b) => b.id)).toEqual(['b_2']);
  });

  it('removes every build of a type', () => {
    const answers = withBuilds(
      build({ id: 'b_1', type: 'standard' }),
      build({ id: 'b_2', type: 'overmold' }),
      build({ id: 'b_3', type: 'standard' }),
    );
    expect(removeBuildsOfType(answers, 'standard').builds.map((b) => b.id)).toEqual(['b_2']);
  });

  it('does not mutate the input', () => {
    const answers = withBuilds(build());
    removeBuild(answers, 'b_1');
    removeBuildsOfType(answers, 'standard');
    expect(answers.builds).toHaveLength(1);
  });
});

describe('renameBuild', () => {
  it('stores the raw name on the matching build', () => {
    const answers = withBuilds(build({ id: 'b_1' }), build({ id: 'b_2' }));
    const next = renameBuild(answers, 'b_2', '  Lot A ');
    expect(next.builds[0].name).toBe('Build');
    expect(next.builds[1].name).toBe('  Lot A ');
    expect(answers.builds[1].name).toBe('Build');
  });
});

describe('buildNameError', () => {
  const answers = withBuilds(
    build({ id: 'b_1', name: 'Standard assembly 1' }),
    build({ id: 'b_2', name: 'Standard assembly 2' }),
  );

  it('returns null for a valid unique name', () => {
    expect(buildNameError(renameBuild(answers, 'b_1', 'Lot A'), 'b_1')).toBeNull();
  });

  it('asks for a name when blank after trimming', () => {
    expect(buildNameError(renameBuild(answers, 'b_1', '  '), 'b_1')).toBe('Enter a build name');
  });

  it('rejects names over 60 characters', () => {
    const long = 'a'.repeat(61);
    expect(buildNameError(renameBuild(answers, 'b_1', long), 'b_1')).toBe(
      'Use 60 characters or fewer',
    );
  });

  it('accepts exactly 60 characters', () => {
    const exact = 'a'.repeat(60);
    expect(buildNameError(renameBuild(answers, 'b_1', exact), 'b_1')).toBeNull();
  });

  it('rejects a name another build already uses, ignoring case and spaces', () => {
    expect(buildNameError(renameBuild(answers, 'b_1', 'standard assembly 2 '), 'b_1')).toBe(
      'Another build already has this name',
    );
  });

  it('does not count the build itself as a duplicate', () => {
    expect(buildNameError(answers, 'b_1')).toBeNull();
  });

  it('asks for a name when the build id is unknown', () => {
    expect(buildNameError(answers, 'b_9')).toBe('Enter a build name');
  });
});

describe('setDieArrival', () => {
  it('sets and clears the arrival on one build', () => {
    const answers = withBuilds(build({ id: 'b_1' }), build({ id: 'b_2' }));
    const set = setDieArrival(answers, 'b_2', 'tape');
    expect(set.builds[1].dieArrival).toBe('tape');
    expect(set.builds[0]).toBe(answers.builds[0]);
    expect(setDieArrival(set, 'b_2', null).builds[1].dieArrival).toBeNull();
  });
});

describe('setWaferPrep', () => {
  it('turning on sets waferPrep to an object and keeps existing data', () => {
    const on = setWaferPrep(emptyAnswers(), true);
    expect(on.waferPrep).toEqual({});
    const withData = { ...emptyAnswers(), waferPrep: { w: { x: 1 } } };
    expect(setWaferPrep(withData, true).waferPrep).toEqual({ w: { x: 1 } });
  });

  it('turning on sets services.waferPrep to true and leaves the input unchanged', () => {
    const answers = emptyAnswers();
    const snapshot = structuredClone(answers);
    expect(setWaferPrep(answers, true).services.waferPrep).toBe(true);
    expect(answers).toEqual(snapshot);
  });

  it('turning off sets services.waferPrep to false and leaves the input unchanged', () => {
    const answers: FlowAnswers = {
      ...emptyAnswers(),
      services: { waferPrep: true },
      waferPrep: {},
    };
    const snapshot = structuredClone(answers);
    expect(setWaferPrep(answers, false).services.waferPrep).toBe(false);
    expect(answers).toEqual(snapshot);
  });

  it('turning off clears waferPrep and resets only wafer_prep builds', () => {
    const answers: FlowAnswers = {
      ...withBuilds(
        build({ id: 'b_1', dieArrival: 'wafer_prep' }),
        build({ id: 'b_2', dieArrival: 'tape' }),
      ),
      waferPrep: { w: { x: 1 } },
    };
    const snapshot = structuredClone(answers);
    const off = setWaferPrep(answers, false);
    expect(off.waferPrep).toBeNull();
    expect(off.builds.map((b) => b.dieArrival)).toEqual([null, 'tape']);
    expect(off.builds[1]).toBe(answers.builds[1]);
    expect(answers).toEqual(snapshot);
  });
});

describe('buildHasAnswers', () => {
  it('is false for a build with no module answers', () => {
    expect(buildHasAnswers(build())).toBe(false);
  });

  it('is true when any module has an answer', () => {
    const b = build({ modules: { dieInfo: { d: { size: '2' } } } });
    expect(buildHasAnswers(b)).toBe(true);
  });
});

describe('needsConfirmToDisableWaferPrep', () => {
  it('is false when nothing depends on wafer prep', () => {
    expect(needsConfirmToDisableWaferPrep(emptyAnswers())).toBe(false);
  });

  it('is true when wafer prep has answers', () => {
    const answers = { ...emptyAnswers(), waferPrep: { w: { x: 1 } } };
    expect(needsConfirmToDisableWaferPrep(answers)).toBe(true);
  });

  it('is true when a build takes its die from wafer prep', () => {
    const answers = withBuilds(build({ dieArrival: 'wafer_prep' }));
    expect(needsConfirmToDisableWaferPrep(answers)).toBe(true);
  });
});
