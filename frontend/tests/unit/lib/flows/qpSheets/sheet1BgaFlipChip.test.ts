// QP sheet 1 (FM046 BGA / flip chip / COB, pages 1-3): flip chip only, die in
// waffle packs, BGA package from QP. QP highlighted ball size, photo before
// sealing and first article approval as missing.
import { describe, it, expect } from 'vitest';
import { buildSection, filledBuild, filledOrder, submit, um, withModule } from './sheetFixtures';

function sheet1(blanks: Record<string, unknown>) {
  let build = filledBuild('bgaFcCob', 'waffle_pack');
  build = withModule(build, 'dieInfo', {
    'die.die_length': um(8637), 'die.die_width': um(7686), 'die.die_thickness': um(775), 'die.pad_opening': um(80),
  });
  // #250: assembly type first, bumps in flip chip; metallization is no longer asked.
  build = withModule(build, 'assemblyType', { 'assembly.assembly_type': ['flip_chip'] });
  build = withModule(build, 'flipChip', {
    'flip_chip.bump_metallurgy': 'lead_free', 'flip_chip.bump_diameter': um(102), 'flip_chip.bump_height': um(75),
  });
  build = withModule(build, 'package', {
    'package.provider': 'qp', 'package.package_type': 'bga', 'package.outline_drawing_number': '502061',
    'package.pitch': um(150), 'package.die_per_package': 1, 'package.package_quantity': 100,
    'package.bga_balling': 'no', 'package.photos': 'no', 'package.first_article': 'no',
    ...blanks,
  });
  return filledOrder(build);
}

describe('QP sheet 1: BGA flip chip with blanks', () => {
  it('blocks submit on exactly the package answers QP highlighted', () => {
    const result = submit(sheet1({
      'package.bga_balling': undefined, 'package.photos': undefined, 'package.first_article': undefined,
    }));
    expect(result.valid).toBe(false);
    expect(result.errors).toEqual({
      [buildSection('package')]: {
        'package.bga_balling': expect.any(String),
        'package.photos': expect.any(String),
        'package.first_article': expect.any(String),
      },
    });
  });

  it('asks ball size once balling is answered yes', () => {
    const result = submit(sheet1({
      'package.bga_balling': 'yes', 'package.ball_size': undefined, 'package.ball_composition': undefined,
    }));
    expect(result.errors[buildSection('package')]).toEqual({
      'package.ball_size': expect.any(String), 'package.ball_composition': expect.any(String),
    });
  });

  it('submits once the highlighted answers are given', () => {
    expect(submit(sheet1({})).valid).toBe(true);
  });
});
