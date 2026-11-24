// Where the build sheet runner loads, saves, submits and uploads. The portal
// uses the API (apiFlowBackend, the context default). The QA preview (frontend/qa)
// provides localFlowBackend, which keeps everything in the browser. Components
// read it from FlowBackendContext, so nothing below the runner knows which one
// it has.
import { createContext, useContext } from 'react';
import type { FlowAnswers, FlowPosition, ModulePins, ModuleSchemas } from '@/lib/flows/types';
import type { UploadedFileRef } from '@/lib/forms/types';
import type { AccountContact } from '@/lib/validation/accountContact';
import { apiFlowBackend } from './apiFlowBackend';

export type FlowLoad = {
  formId: string;
  name: string;
  modules: ModuleSchemas;
  pins: ModulePins;
  answers: FlowAnswers;
  position: FlowPosition | null;
  // The user's saved contact details (#125); absent where there is no account (QA preview).
  accountContact?: AccountContact;
};

export type FlowLoadState =
  | { state: 'loading' }
  | { state: 'error'; message: string }
  | { state: 'ready'; data: FlowLoad };

export interface FlowDraft {
  data: FlowAnswers;
  position: FlowPosition;
  pins: ModulePins;
}

export type SubmitResult = { ok: true } | { ok: false; error?: string };

export interface UploadTarget {
  formId: string;
  fieldId: string;
}

export interface FlowBackend {
  // Resolves to 'ready' or 'error', never 'loading'.
  load(): Promise<FlowLoadState>;
  // Throws when the draft was not saved.
  saveDraft(formId: string, draft: FlowDraft): Promise<void>;
  // Throws on a network failure; a refused submit resolves with ok: false.
  submit(formId: string, body: { data: FlowAnswers; pins: ModulePins }): Promise<SubmitResult>;
  // Saves the user's contact details to their account (#125); resolves false
  // when they were not saved. Absent where there is no account (QA preview).
  saveContact?(contact: AccountContact): Promise<boolean>;
  // Throws when any file was not stored. Returns one ref per file, in order.
  uploadFiles(target: UploadTarget, files: readonly File[]): Promise<UploadedFileRef[]>;
}

export const FlowBackendContext = createContext<FlowBackend>(apiFlowBackend);

export function useFlowBackend(): FlowBackend {
  return useContext(FlowBackendContext);
}
