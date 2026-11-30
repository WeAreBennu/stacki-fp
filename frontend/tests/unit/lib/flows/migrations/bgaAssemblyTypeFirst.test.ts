// Flow version 1 to 2 (#250): BGA drafts move project name and assembly type
// to the new first section and the bump answers to flip chip.
import { describe, it, expect } from 'vitest';
import { emptyAnswers } from '@/lib/flows/answers';
import { bgaAssemblyTypeFirst } from '@/lib/flows/migrations/bgaAssemblyTypeFirst';
import type { Build, FlowAnswers } from '@/lib/flows/types';

const um = (value: number) => ({ value, unit: 'um' });

function v1Bga(): Build {
  return {
    id: 'b_1', type: 'bgaFcCob', name: 'Build A', dieArrival: 'waffle_pack',
    modules: {
      dieInfo: { die: { die_length: um(10) } },
      package: {
        die: {
          metallization: 'AlCu', bumped_die: 'yes', bump_metallurgy: 'gold',
          bump_diameter: um(100), bump_height: um(75),
        },
        package: {
          project_name: 'Apollo', assembly_type: ['flip_chip'], package_type: 'bga',
          provider: 'customer', pad_length: um(1), pad_width: um(1), package_height: um(1), pitch: um(150),
        },
      },
      flipChip: { flip_chip: { underfill: 'yes' } },
    },
  };
}

const order = (...builds: Build[]): FlowAnswers => ({ ...emptyAnswers(), builds });

describe('bgaAssemblyTypeFirst', () => {
  it('moves project name and assembly type to the assembly type section', () => {
    const [build] = (bgaAssemblyTypeFirst(order(v1Bga())) as FlowAnswers).builds;
    expect(build.modules.assemblyType).toEqual({ assembly: { project_name: 'Apollo', assembly_type: ['flip_chip'] } });
    expect(build.modules.package.package).toEqual({ package_type: 'bga', provider: 'customer', pitch: um(150) });
  });

  it('moves the bump answers to flip chip and drops metallization and "Bumped die?"', () => {
    const [build] = (bgaAssemblyTypeFirst(order(v1Bga())) as FlowAnswers).builds;
    expect(build.modules.flipChip.flip_chip).toEqual({
      underfill: 'yes', bump_metallurgy: 'gold', bump_diameter: um(100), bump_height: um(75),
    });
    expect(build.modules.package.die).toBeUndefined();
  });

  it('keeps bump answers already given in flip chip', () => {
    const build = v1Bga();
    build.modules.flipChip.flip_chip.bump_height = um(80);
    const [migrated] = (bgaAssemblyTypeFirst(order(build)) as FlowAnswers).builds;
    expect(migrated.modules.flipChip.flip_chip.bump_height).toEqual(um(80));
  });

  it('leaves other build types and the input untouched', () => {
    const standard: Build = { ...v1Bga(), id: 'b_2', type: 'standard' };
    const input = order(v1Bga(), standard);
    const before = structuredClone(input);
    const migrated = bgaAssemblyTypeFirst(input) as FlowAnswers;
    expect(migrated.builds[1]).toEqual(standard);
    expect(input).toEqual(before);
  });

  it('migrates a BGA build whose package and flip chip sections were never opened', () => {
    const fresh: Build = { ...v1Bga(), modules: { dieInfo: { die: { die_length: um(10) } } } };
    const [migrated] = (bgaAssemblyTypeFirst(order(fresh)) as FlowAnswers).builds;
    expect(migrated.modules).toEqual({
      dieInfo: { die: { die_length: um(10) } },
      assemblyType: { assembly: {} },
      package: { package: {} },
      flipChip: { flip_chip: {} },
    });
  });

  it('migrates a BGA package section with no steps answered yet', () => {
    const empty: Build = { ...v1Bga(), modules: { package: {} } };
    const [migrated] = (bgaAssemblyTypeFirst(order(empty)) as FlowAnswers).builds;
    expect(migrated.modules.package).toEqual({ package: {} });
  });

  it('passes through answers with no builds', () => {
    expect(bgaAssemblyTypeFirst(null)).toBeNull();
    expect(bgaAssemblyTypeFirst(order())).toEqual(order());
  });
});
