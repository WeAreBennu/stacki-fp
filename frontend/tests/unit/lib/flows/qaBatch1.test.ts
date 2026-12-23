import { describe, expect, it } from 'vitest';
import { emptyAnswers } from '@/lib/flows/answers';
import { addBuild, setWaferPrep } from '@/lib/flows/builds';
import { BUILD_SHEET_MODULES } from '@/lib/flows/modules';
import { carryOverProjectName } from '@/lib/flows/projectNamePrefill';
import type { FormField, FormStep } from '@/lib/forms/types';
import { filledBuild, filledOrder, modules, submit, um, withModule } from './qpSheets/sheetFixtures';
import { useFlowNavigation } from '@/components/flows/useFlowNavigation';
import type { FlowAnswers, FlowPosition, ModuleSchemas } from '@/lib/flows/types';

const moduleBySlug = new Map(BUILD_SHEET_MODULES.map((m) => [m.slug, m]));

function fieldOf(slug: string, stepId: string, fieldId: string): FormField {
  const step = moduleBySlug.get(slug)?.steps.find((s) => s.id === stepId);
  const field = step?.fields.find((f) => f.id === fieldId);
  if (!field) throw new Error(`Missing field ${slug}/${stepId}.${fieldId}`);
  return field;
}

describe('QA Batch 1: quick copy and field updates', () => {
  it('#226 shows the prepaid shipping label note next to shipping account numbers', () => {
    const expected = 'If no account number is provided, QP will contact you for a prepaid shipping label.';
    const account = fieldOf('shared-ending', 'shipping', 'account_number');
    expect(account.helpText).toBe(expected);

    const splits = fieldOf('shared-ending', 'shipping', 'ship_splits');
    const splitAccount = splits.children?.find((c) => c.id === 'split_account_number');
    expect(splitAccount?.helpText).toBe(expected);
  });

  it('#227 points customers to their quote for delivery cycle time with no day counts', () => {
    const delivery = fieldOf('shared-start', 'delivery', 'delivery_speed');
    expect(delivery.helpText).toBe('See your quote for delivery cycle time.');
    for (const option of delivery.options ?? []) {
      expect(option.label).not.toMatch(/\bday/i);
    }
  });

  it('#232 adds examples to every die traceability question', () => {
    const waferPrep = fieldOf('wafer-prep', 'picking', 'traceability');
    const dieInfo = fieldOf('die-info', 'traceability', 'traceability');
    expect(waferPrep.helpText).toBe('Examples: die type, x,y');
    expect(dieInfo.helpText).toBe('Examples: die type, x,y');
  });

  it('#236 asks for the starting serial number on serialization description', () => {
    const field = fieldOf('marking', 'marking', 'serialization_description');
    expect(field.label).toBe('Please describe and define the starting serial number.');
  });

  it('#280 splits Body size into Body length and Body width on standard and overmold packages', () => {
    for (const slug of ['standard-package', 'overmold-package']) {
      const step = moduleBySlug.get(slug)?.steps.find((s) => s.id === 'package');
      const ids = step?.fields.map((f) => f.id) ?? [];
      expect(ids).not.toContain('body_size');
      expect(ids).toContain('body_length');
      expect(ids).toContain('body_width');

      const bodyLength = fieldOf(slug, 'package', 'body_length');
      const bodyWidth = fieldOf(slug, 'package', 'body_width');
      expect(bodyLength.label).toBe('Body length');
      expect(bodyLength.type).toBe('unit');
      expect(bodyWidth.label).toBe('Body width');
      expect(bodyWidth.type).toBe('unit');
    }

    const build = withModule(
      filledBuild('standard', 'waffle_pack'),
      'package',
      { 'package.body_length': um(7, 'mm'), 'package.body_width': um(7.94, 'mm') },
    );
    const order = filledOrder(build);
    expect(submit(order).errors).toEqual({});
    expect(order.builds[0].modules.package.package.body_width).toEqual(um(7.94, 'mm'));
    expect(order.builds[0].modules.package.package.body_length).toEqual(um(7, 'mm'));
  });
});

describe('#278 carryOverProjectName', () => {
  it('carries Project name from wafer prep onto standard, overmold, and BGA builds', () => {
    let answers = setWaferPrep(emptyAnswers(), true);
    answers = { ...answers, waferPrep: { wafer: { project_name: 'Alpha-42' } } };
    answers = addBuild(answers, 'standard');
    answers = addBuild(answers, 'overmold');
    answers = addBuild(answers, 'bgaFcCob');

    const [std, om, bga] = answers.builds;
    const afterStd = carryOverProjectName(answers, `build:${std.id}:dieInfo`, modules);
    expect(afterStd.builds[0].modules.package?.package?.project_name).toBe('Alpha-42');

    const afterOm = carryOverProjectName(afterStd, `build:${om.id}:package`, modules);
    expect(afterOm.builds[1].modules.package?.package?.project_name).toBe('Alpha-42');

    const afterBga = carryOverProjectName(afterOm, `build:${bga.id}:assemblyType`, modules);
    expect(afterBga.builds[2].modules.assemblyType?.assembly?.project_name).toBe('Alpha-42');
  });

  it('carries Project name from an earlier build when wafer prep is absent or blank', () => {
    let answers = addBuild(emptyAnswers(), 'standard');
    answers = addBuild(answers, 'overmold');
    const [first, second] = answers.builds;
    answers = {
      ...answers,
      builds: answers.builds.map((b) =>
        b.id === first.id ? { ...b, modules: { package: { package: { project_name: 'Build-One' } } } } : b,
      ),
    };

    const next = carryOverProjectName(answers, `build:${second.id}:dieInfo`, modules);
    expect(next.builds[1].modules.package?.package?.project_name).toBe('Build-One');
  });

  it('keeps an existing per-build Project name instead of overwriting it', () => {
    let answers = setWaferPrep(emptyAnswers(), true);
    answers = { ...answers, waferPrep: { wafer: { project_name: 'Wafer-Name' } } };
    answers = addBuild(answers, 'standard');
    const [build] = answers.builds;
    answers = {
      ...answers,
      builds: [{ ...build, modules: { package: { package: { project_name: 'Custom-Device' } } } }],
    };

    const next = carryOverProjectName(answers, `build:${build.id}:package`, modules);
    expect(next).toBe(answers);
    expect(next.builds[0].modules.package?.package?.project_name).toBe('Custom-Device');
  });

  it('does nothing for non-build sections, unknown builds, or when no earlier project name exists', () => {
    const answers = addBuild(emptyAnswers(), 'standard');
    expect(carryOverProjectName(answers, 'start', modules)).toBe(answers);
    expect(carryOverProjectName(answers, 'build:missing:dieInfo', modules)).toBe(answers);
    expect(carryOverProjectName(answers, 'build:malformed' as never, modules)).toBe(answers);
    expect(carryOverProjectName(answers, `build:${answers.builds[0].id}:dieInfo`, modules)).toBe(answers);
  });

  describe('when the target module has no active Project name field', () => {
    const withPackageStep = (change: (step: FormStep) => FormStep): ModuleSchemas => ({
      ...modules,
      'standard-package': {
        ...modules['standard-package'],
        steps: modules['standard-package'].steps.map((s) => (s.id === 'package' ? change(s) : s)),
      },
    });
    const { 'standard-package': _omitted, ...withoutPackageModule } = modules;

    it.each<[string, ModuleSchemas]>([
      ['field removed', withPackageStep((s) => ({ ...s, fields: s.fields.filter((f) => f.id !== 'project_name') }))],
      ['field disabled', withPackageStep((s) => ({
        ...s, fields: s.fields.map((f) => (f.id === 'project_name' ? { ...f, disabled: true } : f)),
      }))],
      ['step disabled', withPackageStep((s) => ({ ...s, disabled: true }))],
      ['module not loaded', withoutPackageModule],
    ])('returns the answers unchanged: %s', (_case, loaded) => {
      const prepped = { ...setWaferPrep(emptyAnswers(), true), waferPrep: { wafer: { project_name: 'Alpha-42' } } };
      const answers = addBuild(prepped, 'standard');
      const section = `build:${answers.builds[0].id}:dieInfo` as const;

      expect(carryOverProjectName(answers, section, modules)).not.toBe(answers);
      expect(carryOverProjectName(answers, section, loaded)).toBe(answers);
    });
  });

  it('carries Project name during useFlowNavigation goNext and jump, also into a build added later', () => {
    let answers: FlowAnswers = setWaferPrep(emptyAnswers(), true);
    answers = { ...answers, waferPrep: { wafer: { project_name: 'Nav-Proj' } } };
    answers = addBuild(answers, 'standard');
    const buildId = answers.builds[0].id;
    const positions: FlowPosition[] = [];

    const nav = useFlowNavigation({
      modules,
      answers,
      setAnswers: (next) => {
        answers = next;
      },
      order: ['waferPrep', `build:${buildId}:dieInfo`],
      current: 'waferPrep',
      setPosition: (pos) => positions.push(pos),
    });

    nav.goNext();
    expect(answers.builds[0].modules.package?.package?.project_name).toBe('Nav-Proj');
    nav.goBack();

    const endNav = useFlowNavigation({
      modules,
      answers,
      setAnswers: () => {},
      order: ['waferPrep', `build:${buildId}:dieInfo`],
      current: `build:${buildId}:dieInfo`,
      setPosition: (pos) => positions.push(pos),
    });
    endNav.goNext();
    endNav.goBack();
    expect(positions[positions.length - 1]).toEqual({ section: 'waferPrep', step: 0 });

    let jumpAnswers: FlowAnswers = setWaferPrep(emptyAnswers(), true);
    jumpAnswers = { ...jumpAnswers, waferPrep: { wafer: { project_name: 'Jump-Proj' } } };
    jumpAnswers = addBuild(jumpAnswers, 'overmold');
    const jumpId = jumpAnswers.builds[0].id;
    const jumpNav = useFlowNavigation({
      modules,
      answers: jumpAnswers,
      setAnswers: (next) => {
        jumpAnswers = next;
      },
      order: ['waferPrep', `build:${jumpId}:dieInfo`],
      current: 'waferPrep',
      setPosition: (pos) => positions.push(pos),
    });

    jumpNav.jump(`build:${jumpId}:dieInfo`);
    expect(jumpAnswers.builds[0].modules.package?.package?.project_name).toBe('Jump-Proj');

    jumpNav.addAnother('bgaFcCob');
    expect(positions[positions.length - 1]).toEqual({ section: 'services', step: 0 });
    const addedSection = `build:${jumpAnswers.builds[1].id}:assemblyType` as const;
    useFlowNavigation({
      modules,
      answers: jumpAnswers,
      setAnswers: (next) => {
        jumpAnswers = next;
      },
      order: ['services', addedSection],
      current: 'services',
      setPosition: (pos) => positions.push(pos),
    }).goNext();
    expect(jumpAnswers.builds[1].modules.assemblyType?.assembly?.project_name).toBe('Jump-Proj');
  });
});
