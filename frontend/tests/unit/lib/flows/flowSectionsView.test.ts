import { describe, it, expect } from 'vitest';
import { flowSectionsView } from '@/lib/flows/flowSectionsView';
import { BUILD_SHEET_FLOW } from '@/lib/flows/buildSheet';
import type { Build } from '@/lib/flows/types';
import { answersWith, testModules } from './fixtures';

const build = (
  id: string,
  name: string,
  type: Build['type'] = 'standard',
  dieArrival: Build['dieArrival'] = 'tape',
  modules: Build['modules'] = {},
): Build => ({ id, type, name, dieArrival, modules });

const twoBuilds = () =>
  answersWith({
    services: { waferPrep: true },
    waferPrep: { main: { note: 'Wafer note' } },
    builds: [
      build('b1', 'Alpha', 'standard', 'tape', { dieInfo: { main: { note: 'Die note' } } }),
      build('b2', 'Beta', 'overmold', null),
    ],
  });

describe('flowSectionsView', () => {
  it('lists the sections in flow order and groups build sections by build name', () => {
    const sections = flowSectionsView(BUILD_SHEET_FLOW, testModules(), twoBuilds());

    expect(sections.map((s) => s.path)).toEqual([
      'start',
      'services',
      'furnished',
      'waferPrep',
      'build:b1:dieInfo',
      'build:b1:package',
      'build:b1:wireBond',
      'build:b1:sealing',
      'build:b1:marking',
      'build:b2:dieInfo',
      'build:b2:package',
      'build:b2:wireBond',
      'build:b2:marking',
      'ending',
    ]);
    const groups = sections.map((s) => s.group).filter((g) => g !== undefined);
    expect([...new Set(groups)]).toEqual(['Alpha', 'Beta']);
    expect(sections.find((s) => s.path === 'build:b2:dieInfo')?.group).toBe('Beta');
    expect(sections.find((s) => s.path === 'start')?.group).toBeUndefined();
  });

  it('lists the services fields with wafer prep and each build type and die arrival', () => {
    const services = flowSectionsView(BUILD_SHEET_FLOW, testModules(), twoBuilds()).find(
      (s) => s.path === 'services',
    );
    expect(services?.title).toBe('Services and builds');
    expect(services?.fields).toEqual([
      { key: 'services.waferPrep', label: 'Wafer prep', value: 'Yes' },
      { key: 'services.b1.type', label: 'Alpha: type', value: 'Standard assembly' },
      { key: 'services.b1.dieArrival', label: 'Alpha: die arrival', value: 'Tape' },
      { key: 'services.b2.type', label: 'Beta: type', value: 'Overmold' },
      { key: 'services.b2.dieArrival', label: 'Beta: die arrival', value: 'Not set' },
    ]);
  });

  it('shows wafer prep as No when it is not chosen', () => {
    const sections = flowSectionsView(BUILD_SHEET_FLOW, testModules(), answersWith({}));
    const services = sections.find((s) => s.path === 'services');
    expect(services?.fields).toEqual([{ key: 'services.waferPrep', label: 'Wafer prep', value: 'No' }]);
    expect(sections.some((s) => s.path === 'waferPrep')).toBe(false);
  });

  it('lists each stored field with its module label and skips unknown values', () => {
    const sections = flowSectionsView(BUILD_SHEET_FLOW, testModules(), twoBuilds());
    const dieInfo = sections.find((s) => s.path === 'build:b1:dieInfo');
    expect(dieInfo?.title).toBe('Die Info');
    expect(dieInfo?.fields).toEqual([
      { key: 'build:b1:dieInfo.main.note', label: 'Note', value: 'Die note' },
    ]);
    expect(sections.find((s) => s.path === 'build:b2:dieInfo')?.fields).toEqual([]);
    expect(sections.find((s) => s.path === 'waferPrep')?.fields).toEqual([
      { key: 'waferPrep.main.note', label: 'Note', value: 'Wafer note' },
    ]);
  });

  it('shows a select/checkbox field by its option label, not its stored value', () => {
    const answers = answersWith({
      builds: [build('b1', 'Alpha', 'bgaFcCob', 'tape', { assemblyType: { assembly: { assembly_type: ['wire_bond'] } } })],
    });
    const sections = flowSectionsView(BUILD_SHEET_FLOW, testModules(), answers);
    const bgaPackage = sections.find((s) => s.path === 'build:b1:assemblyType');
    expect(bgaPackage?.fields).toEqual([
      { key: 'build:b1:assemblyType.assembly.assembly_type', label: 'Assembly type', value: ['Wire bond'] },
    ]);
  });

  it('falls back to the raw value for an option the field no longer lists', () => {
    const answers = answersWith({
      builds: [build('b1', 'Alpha', 'bgaFcCob', 'tape', { assemblyType: { assembly: { assembly_type: ['retired_option'] } } })],
    });
    const sections = flowSectionsView(BUILD_SHEET_FLOW, testModules(), answers);
    const bgaPackage = sections.find((s) => s.path === 'build:b1:assemblyType');
    expect(bgaPackage?.fields).toEqual([
      { key: 'build:b1:assemblyType.assembly.assembly_type', label: 'Assembly type', value: ['retired_option'] },
    ]);
  });

  it('maps a scalar (non-array) option value to its label too', () => {
    const answers = answersWith({
      builds: [build('b1', 'Alpha', 'bgaFcCob', 'tape', { assemblyType: { assembly: { assembly_type: 'wire_bond' as any } } })],
    });
    const sections = flowSectionsView(BUILD_SHEET_FLOW, testModules(), answers);
    const bgaPackage = sections.find((s) => s.path === 'build:b1:assemblyType');
    expect(bgaPackage?.fields).toEqual([
      { key: 'build:b1:assemblyType.assembly.assembly_type', label: 'Assembly type', value: 'Wire bond' },
    ]);
  });

  it('falls back to the raw scalar value when it is not one of the field options', () => {
    const answers = answersWith({
      builds: [build('b1', 'Alpha', 'bgaFcCob', 'tape', { assemblyType: { assembly: { assembly_type: 'retired' as any } } })],
    });
    const sections = flowSectionsView(BUILD_SHEET_FLOW, testModules(), answers);
    const bgaPackage = sections.find((s) => s.path === 'build:b1:assemblyType');
    expect(bgaPackage?.fields).toEqual([
      { key: 'build:b1:assemblyType.assembly.assembly_type', label: 'Assembly type', value: 'retired' },
    ]);
  });

  it('skips null, empty and undefined values', () => {
    const answers = answersWith({
      start: { main: { note: '' } },
      ending: { main: { note: null as unknown as string } },
      builds: [build('b1', 'Alpha', 'standard', 'tape', { marking: { main: {} } })],
    });
    const sections = flowSectionsView(BUILD_SHEET_FLOW, testModules(), answers);
    expect(sections.find((s) => s.path === 'start')?.fields).toEqual([]);
    expect(sections.find((s) => s.path === 'ending')?.fields).toEqual([]);
    expect(sections.find((s) => s.path === 'build:b1:marking')?.fields).toEqual([]);
  });
});
