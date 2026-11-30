import { describe, expect, it } from 'vitest';
import {
  clearPreview,
  localFlowBackend,
  memoryStore,
  PREVIEW_FORM_ID,
  previewModules,
} from '@/components/flows/localFlowBackend';
import { emptyAnswers } from '@/lib/flows/answers';
import { BUILD_SHEET_FLOW, moduleSlugsOf } from '@/lib/flows/buildSheet';
import { BUILD_SHEET_MODULES } from '@/lib/flows/modules';
import type { FlowPosition } from '@/lib/flows/types';

const position: FlowPosition = { section: 'start', step: 1 };

async function readyLoad(backend: ReturnType<typeof localFlowBackend>) {
  const result = await backend.load();
  if (result.state !== 'ready') throw new Error(`expected ready, got ${result.state}`);
  return result.data;
}

describe('previewModules', () => {
  it('pins every module the flow uses at revision 1', () => {
    const { modules, pins } = previewModules(BUILD_SHEET_MODULES);
    for (const slug of moduleSlugsOf(BUILD_SHEET_FLOW)) {
      expect(modules[slug]?.revision).toBe(1);
      expect(pins[slug]).toBe(1);
    }
  });

  it('includes editable your_name, your_email and your_phone fields in Contacts (#222)', () => {
    const { modules } = previewModules(BUILD_SHEET_MODULES);
    const contacts = modules['shared-start']?.steps.find((step) => step.id === 'contacts');
    const ids = contacts?.fields.map((field) => field.id) ?? [];
    expect(ids).toContain('your_name');
    expect(ids).toContain('your_email');
    expect(ids).toContain('your_phone');
  });
});

describe('localFlowBackend', () => {
  it('starts with empty answers and no position', async () => {
    const data = await readyLoad(localFlowBackend(memoryStore()));
    expect(data.formId).toBe(PREVIEW_FORM_ID);
    expect(data.answers).toEqual(emptyAnswers());
    expect(data.position).toBeNull();
  });

  it('resumes from the saved draft', async () => {
    const store = memoryStore();
    const backend = localFlowBackend(store);
    const answers = { ...emptyAnswers(), start: { contact: { name: 'Chase' } } };
    await backend.saveDraft(PREVIEW_FORM_ID, { data: answers, position, pins: {} });

    const data = await readyLoad(localFlowBackend(store));
    expect(data.answers).toEqual(answers);
    expect(data.position).toEqual(position);
  });

  it('migrates a draft saved before flow versions were stored, as version 1 (#250)', async () => {
    const store = memoryStore();
    const bga = {
      id: 'b_bgaqa00001', type: 'bgaFcCob', name: 'BGA 1', dieArrival: 'tape',
      modules: { package: { package: { assembly_type: ['smt'], project_name: 'Apollo' } } },
    };
    store.setItem('qp-build-sheet-preview:draft', JSON.stringify({ data: { ...emptyAnswers(), builds: [bga] }, position, pins: {} }));

    const [build] = (await readyLoad(localFlowBackend(store))).answers.builds;
    expect(build.modules.assemblyType).toEqual({ assembly: { assembly_type: ['smt'], project_name: 'Apollo' } });
  });

  it('stores the flow version with the draft, so a saved draft is not migrated again', async () => {
    const store = memoryStore();
    await localFlowBackend(store).saveDraft(PREVIEW_FORM_ID, { data: emptyAnswers(), position, pins: {} });
    expect(JSON.parse(store.getItem('qp-build-sheet-preview:draft')!).flowVersion).toBe(BUILD_SHEET_FLOW.version);
  });

  it('ignores a draft it cannot read', async () => {
    const store = memoryStore();
    store.setItem('qp-build-sheet-preview:draft', '{not json');
    expect((await readyLoad(localFlowBackend(store))).answers).toEqual(emptyAnswers());
  });

  it('keeps the submitted order and clears the draft', async () => {
    const store = memoryStore();
    const backend = localFlowBackend(store);
    await backend.saveDraft(PREVIEW_FORM_ID, { data: emptyAnswers(), position, pins: {} });

    expect(await backend.submit(PREVIEW_FORM_ID, { data: emptyAnswers(), pins: {} })).toEqual({ ok: true });
    expect(store.getItem('qp-build-sheet-preview:submitted')).not.toBeNull();
    expect((await readyLoad(backend)).position).toBeNull();
  });

  it('records uploaded files by name and size without sending them', async () => {
    const file = new File(['abc'], 'drawing.pdf');
    const refs = await localFlowBackend(memoryStore()).uploadFiles({ formId: PREVIEW_FORM_ID, fieldId: 'drawings' }, [file]);
    expect(refs).toEqual([{ path: 'preview/drawings/drawing.pdf', name: 'drawing.pdf', size: 3 }]);
  });

  it('clearPreview removes the draft and the submitted order', async () => {
    const store = memoryStore();
    const backend = localFlowBackend(store);
    await backend.submit(PREVIEW_FORM_ID, { data: emptyAnswers(), pins: {} });
    await backend.saveDraft(PREVIEW_FORM_ID, { data: emptyAnswers(), position, pins: {} });
    clearPreview(store);
    expect(store.getItem('qp-build-sheet-preview:draft')).toBeNull();
    expect(store.getItem('qp-build-sheet-preview:submitted')).toBeNull();
  });
});
