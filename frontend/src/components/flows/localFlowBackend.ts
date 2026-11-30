// A FlowBackend that never leaves the browser, for the QA preview (frontend/qa).
// The modules come from the code seed (BUILD_SHEET_MODULES), the draft and the
// last submitted order live in the given store, and an "upload" only records
// the file's name and size.
import { emptyAnswers } from '@/lib/flows/answers';
import { BUILD_SHEET_FLOW } from '@/lib/flows/buildSheet';
import { migrateFlowAnswers } from '@/lib/flows/migrateFlowAnswers';
import { BUILD_SHEET_MODULES } from '@/lib/flows/modules';
import { activeSteps } from '@/lib/forms/activeSchema';
import { clientSteps } from '@/lib/forms/internalFields';
import type { FlowAnswers, FlowPosition, ModulePins, ModuleSchemas, ModuleSeed } from '@/lib/flows/types';
import type { FlowBackend, FlowDraft } from './flowBackend';

// The subset of Web Storage this needs, so tests can pass a plain object.
export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export const PREVIEW_FORM_ID = 'preview';
const DRAFT_KEY = 'qp-build-sheet-preview:draft';
const SUBMITTED_KEY = 'qp-build-sheet-preview:submitted';
const PREVIEW_REVISION = 1;

export function previewModules(seeds: readonly ModuleSeed[]): { modules: ModuleSchemas; pins: ModulePins } {
  const modules: ModuleSchemas = {};
  const pins: ModulePins = {};
  for (const { slug, name, steps } of seeds) {
    // The preview is a new client draft: switched-off (#123) and internal (#121) parts left out.
    modules[slug] = { slug, name, revision: PREVIEW_REVISION, steps: clientSteps(activeSteps(steps)) };
    pins[slug] = PREVIEW_REVISION;
  }
  return { modules, pins };
}

// A stored draft carries the flow version its answers were saved under;
// drafts saved before it was stored are version 1.
interface StoredDraft extends FlowDraft { flowVersion?: number }

function readDraft(store: KeyValueStore): { data: FlowDraft['data']; position: FlowPosition } | null {
  const raw = store.getItem(DRAFT_KEY);
  if (!raw) return null;
  try {
    const draft = JSON.parse(raw) as StoredDraft;
    const data = migrateFlowAnswers(draft.data, draft.flowVersion ?? 1) as FlowAnswers;
    return { data, position: draft.position };
  } catch {
    return null;
  }
}

export function clearPreview(store: KeyValueStore): void {
  store.removeItem(DRAFT_KEY);
  store.removeItem(SUBMITTED_KEY);
}

export function localFlowBackend(
  store: KeyValueStore,
  seeds: readonly ModuleSeed[] = BUILD_SHEET_MODULES,
): FlowBackend {
  const { modules, pins } = previewModules(seeds);

  return {
    async load() {
      const draft = readDraft(store);
      return {
        state: 'ready',
        data: {
          formId: PREVIEW_FORM_ID,
          name: 'QP Build Sheet',
          modules,
          pins,
          answers: draft?.data ?? emptyAnswers(),
          position: draft?.position ?? null,
        },
      };
    },

    async saveDraft(_formId, draft) {
      const stored: StoredDraft = { ...draft, flowVersion: BUILD_SHEET_FLOW.version };
      store.setItem(DRAFT_KEY, JSON.stringify(stored));
    },

    async submit(_formId, body) {
      store.setItem(SUBMITTED_KEY, JSON.stringify(body));
      store.removeItem(DRAFT_KEY);
      return { ok: true };
    },

    async uploadFiles({ fieldId }, files) {
      return files.map((file) => ({ path: `preview/${fieldId}/${file.name}`, name: file.name, size: file.size }));
    },
  };
}

// An in-memory store, for browsers where localStorage is blocked.
export function memoryStore(): KeyValueStore {
  const values = new Map<string, string>();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => void values.set(key, value),
    removeItem: (key) => void values.delete(key),
  };
}
