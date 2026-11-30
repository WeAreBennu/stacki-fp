// #250: the BGA / flip chip / COB build asks assembly type first and branches
// from it (Chase, QP, 2026-11-23 email and 2026-11-24 alignment call).
import { describe, it, expect } from 'vitest';
import { BUILD_SHEET_FLOW } from '@/lib/flows/buildSheet';
import { BUILD_SHEET_MODULES } from '@/lib/flows/modules';
import type { Build } from '@/lib/flows/types';
import { buildSection, filledBuild, filledOrder, submit, withModule } from './sheetFixtures';

type Answers = Record<string, Record<string, unknown>>;

function bgaBuild(answers: Answers): Build {
  return Object.entries(answers).reduce(
    (build, [key, values]) => withModule(build, key, values),
    filledBuild('bgaFcCob', 'waffle_pack'),
  );
}

// A field is asked when leaving it blank blocks submit.
function asks(answers: Answers, key: string, path: string): boolean {
  const blanked = { ...answers, [key]: { ...answers[key], [path]: undefined } };
  const errors = submit(filledOrder(bgaBuild(blanked))).errors[buildSection(key)] ?? {};
  return path in errors;
}

const bgaFromCustomer: Answers = { package: { 'package.package_type': 'bga', 'package.provider': 'customer' } };
const cob: Answers = { package: { 'package.package_type': 'cob' } };
const other: Answers = { package: { 'package.package_type': 'other' } };

describe('BGA build order', () => {
  it('asks project name and assembly type before die info', () => {
    const keys = BUILD_SHEET_FLOW.layouts.bgaFcCob.map((entry) => entry.key);
    expect(keys.slice(0, 3)).toEqual(['assemblyType', 'dieInfo', 'package']);
    expect(asks({}, 'assemblyType', 'assembly.project_name')).toBe(true);
    expect(asks({}, 'assemblyType', 'assembly.assembly_type')).toBe(true);
  });

  it('opens a section per assembly type picked', () => {
    const build = bgaBuild({ assemblyType: { 'assembly.assembly_type': ['flip_chip', 'smt'] } });
    const result = submit(filledOrder(withModule(build, 'flipChip', { 'flip_chip.bump_height': undefined })));
    expect(Object.keys(result.errors)).toEqual([buildSection('flipChip')]);
  });
});

describe('flip chip and bumps', () => {
  const flipChip: Answers = { assemblyType: { 'assembly.assembly_type': ['flip_chip'] } };

  it('asks the bump questions in the flip chip section', () => {
    for (const field of ['bump_metallurgy', 'bump_diameter', 'bump_height']) {
      expect(asks(flipChip, 'flipChip', `flip_chip.${field}`)).toBe(true);
    }
  });

  it('never asks metallization or "Bumped die?"', () => {
    const fieldIds = BUILD_SHEET_MODULES.flatMap((m) => m.steps.flatMap((s) => s.fields.map((f) => f.id)));
    expect(fieldIds).not.toContain('metallization');
    expect(fieldIds).not.toContain('bumped_die');
  });
});

describe('package type', () => {
  it('BGA / LGA asks who provides the substrates, size and balling, not the discrete package sizes', () => {
    expect(asks(bgaFromCustomer, 'package', 'package.provider')).toBe(true);
    expect(asks(bgaFromCustomer, 'package', 'package.decapsulation')).toBe(true);
    expect(asks(bgaFromCustomer, 'package', 'package.package_size')).toBe(true);
    expect(asks(bgaFromCustomer, 'package', 'package.bga_balling')).toBe(true);
    for (const field of ['pad_length', 'pad_width', 'package_height']) {
      expect(asks(bgaFromCustomer, 'package', `package.${field}`)).toBe(false);
    }
  });

  it('asks decapsulation only for substrates the customer provides', () => {
    const fromQp = { package: { 'package.package_type': 'bga', 'package.provider': 'qp' } };
    expect(asks(fromQp, 'package', 'package.decapsulation')).toBe(false);
  });

  it('asks ball composition and size only when balling is required', () => {
    const balled = { package: { ...bgaFromCustomer.package, 'package.bga_balling': 'yes' } };
    expect(asks(balled, 'package', 'package.ball_composition')).toBe(true);
    expect(asks(balled, 'package', 'package.ball_size')).toBe(true);
    const unballed = { package: { ...bgaFromCustomer.package, 'package.bga_balling': 'no' } };
    expect(asks(unballed, 'package', 'package.ball_size')).toBe(false);
  });

  it('COB / PCB asks about backside components, not substrates or decapsulation', () => {
    expect(asks(cob, 'package', 'package.backside_components')).toBe(true);
    expect(asks(cob, 'package', 'package.provider')).toBe(false);
    expect(asks(cob, 'package', 'package.decapsulation')).toBe(false);
    expect(asks(cob, 'package', 'package.bga_balling')).toBe(false);
  });

  it('Other asks for a description', () => {
    expect(asks(other, 'package', 'package.package_type_other')).toBe(true);
    expect(asks(other, 'package', 'package.provider')).toBe(false);
  });

  it('wire bond still asks die attach for COB / PCB and Other boards', () => {
    const wireBond = { 'assembly.assembly_type': ['wire_bond'] };
    expect(asks({ ...cob, assemblyType: wireBond }, 'wireBond', 'bonding.die_attach')).toBe(true);
    expect(asks({ ...other, assemblyType: wireBond }, 'wireBond', 'bonding.die_attach')).toBe(true);
  });

  it('a decapsulation answer left from a BGA / LGA package does not ask the decapsulated die attach on a board', () => {
    const staleDecap = { package: { 'package.package_type': 'cob', 'package.provider': 'customer', 'package.decapsulation': 'yes' } };
    const build = bgaBuild({ ...staleDecap, assemblyType: { 'assembly.assembly_type': ['wire_bond'] } });
    const blank = withModule(build, 'wireBond', { 'bonding.die_attach': undefined, 'bonding.die_attach_decap': undefined });
    const errors = submit(filledOrder(blank)).errors[buildSection('wireBond')] ?? {};
    expect(Object.keys(errors)).toEqual(['bonding.die_attach']);
  });
});

describe('die attach outside BGA boards', () => {
  it('a standard "Other" package the customer decapsulates keeps the decapsulated die attach only', () => {
    const build = withModule(filledBuild('standard', 'waffle_pack'), 'package', {
      'package.provider': 'customer', 'package.decapsulation': 'yes', 'package.package_type': 'other',
    });
    const blank = withModule(build, 'wireBond', { 'bonding.die_attach': undefined, 'bonding.die_attach_decap': undefined });
    const errors = submit(filledOrder(blank)).errors[buildSection('wireBond')] ?? {};
    expect(Object.keys(errors)).toEqual(['bonding.die_attach_decap']);
  });
});

describe('SMT', () => {
  it('asks for a layout diagram', () => {
    const smt = { assemblyType: { 'assembly.assembly_type': ['smt'] } };
    expect(asks(smt, 'smt', 'smt.layout_diagram')).toBe(true);
  });
});
