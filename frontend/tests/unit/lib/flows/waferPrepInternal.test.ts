// #230: QP only checkboxes in the Backgrind step of wafer prep. Clients never
// get them (runner, submit), staff fill them in on the submission page.
import { describe, it, expect } from 'vitest';
import { answersWith } from './fixtures';
import { previewModules } from '@/components/flows/localFlowBackend';
import { BUILD_SHEET_FLOW } from '@/lib/flows/buildSheet';
import { clientModules } from '@/lib/flows/clientModules';
import { internalSectionsOf, validateInternalData } from '@/lib/flows/internalData';
import { BUILD_SHEET_MODULES } from '@/lib/flows/modules';
import { waferPrep } from '@/lib/flows/modules/waferPrep';
import { validateFlowSubmission } from '@/lib/flows/validateFlowSubmission';
import type { ModuleSchemas } from '@/lib/flows/types';

const seeded = (): ModuleSchemas =>
  Object.fromEntries(BUILD_SHEET_MODULES.map((seed) => [seed.slug, { ...seed, revision: 1 }]));

const backgrindOf = (modules: ModuleSchemas) =>
  modules['wafer-prep'].steps.find((step) => step.id === 'backgrind')!;

const withWaferPrep = (backgrind: Record<string, unknown>) =>
  answersWith({ services: { waferPrep: true }, waferPrep: { backgrind } });

describe('wafer prep Backgrind QP processing field', () => {
  it('is one internal, optional checkbox field with the two QP processes', () => {
    const field = backgrindOf(seeded()).fields.find((f) => f.id === 'qp_processing');
    expect(field).toMatchObject({
      type: 'checkbox',
      multiple: true,
      internal: true,
      validation: { required: false },
      options: [
        { value: 'laser_groove', label: 'Laser groove needed' },
        { value: 'backside_metallization', label: 'Backside metallization needed' },
      ],
    });
    expect(field?.showIf).toBeUndefined();
  });

  it('is left out of the client view of the module', () => {
    const client = backgrindOf(clientModules(seeded()));
    expect(client.fields.map((f) => f.id)).toEqual(
      waferPrep.steps.find((s) => s.id === 'backgrind')!.fields.filter((f) => !f.internal).map((f) => f.id),
    );
    expect(client.fields.some((f) => f.id === 'qp_processing')).toBe(false);
  });

  it('is left out of the QA preview', () => {
    expect(backgrindOf(previewModules(BUILD_SHEET_MODULES).modules).fields.map((f) => f.id)).not.toContain('qp_processing');
  });

  it('is shown to staff in the wafer prep section, alone', () => {
    const sections = internalSectionsOf(BUILD_SHEET_FLOW, seeded(), withWaferPrep({ backgrind: 'no' }));
    const section = sections.find((s) => s.path === 'waferPrep');
    expect(section?.steps.map((s) => s.id)).toEqual(['backgrind']);
    expect(section?.steps[0].fields.map((f) => f.id)).toEqual(['qp_processing']);
  });

  it('accepts a staff value and refuses an unknown option', () => {
    const sections = internalSectionsOf(BUILD_SHEET_FLOW, seeded(), withWaferPrep({ backgrind: 'yes' }));
    const ok = { waferPrep: { backgrind: { qp_processing: ['laser_groove', 'backside_metallization'] } } };
    expect(validateInternalData(sections, ok)).toEqual({});
    const bad = validateInternalData(sections, { waferPrep: { backgrind: { qp_processing: ['plating'] } } });
    expect(Object.keys(bad)).toEqual(['waferPrep.backgrind.qp_processing']);
  });

  it('refuses a value posted by a client as an unknown field', () => {
    const result = validateFlowSubmission(
      BUILD_SHEET_FLOW,
      clientModules(seeded()),
      withWaferPrep({ backgrind: 'no', qp_processing: ['laser_groove'] }),
    );
    expect(result.valid).toBe(false);
    expect(result.errors.waferPrep['backgrind.qp_processing']).toBe('Unknown field: backgrind.qp_processing');
  });
});
