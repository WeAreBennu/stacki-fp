// The portal's flow backend: the build sheet API for the flow, its draft and
// submit, the user's contact details (#125), and Supabase Storage for uploaded files.
import { authFetch } from '@/lib/db/authFetch';
import { supabase } from '@/lib/db/supabase';
import { uploadBuildSheetFile } from '@/lib/storage/buildSheetUploads';
import { sendJson } from '@/lib/http/sendJson';
import type { FlowBackend, FlowLoad, FlowLoadState } from './flowBackend';

const FLOW_URL = '/api/flows/build-sheet';
const LOAD_FAILED = 'Failed to load the build sheet';

async function load(): Promise<FlowLoadState> {
  try {
    const response = await authFetch(FLOW_URL);
    if (response.ok) {
      return { state: 'ready', data: (await response.json()) as FlowLoad };
    }
    // 409: the pinned version is gone; 403: a client with no company (#199).
    if (response.status === 409 || response.status === 403) {
      const body = (await response.json()) as { error: string };
      return { state: 'error', message: body.error };
    }
  } catch {
    // Network failure or unreadable body: fall through to the generic message.
  }
  return { state: 'error', message: LOAD_FAILED };
}

export const apiFlowBackend: FlowBackend = {
  load,

  async saveDraft(formId, draft) {
    const response = await authFetch(`/api/forms/${formId}/draft`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(draft),
    });
    if (!response.ok) throw new Error('Failed to save draft');
  },

  async submit(formId, body) {
    const response = await authFetch(`/api/forms/${formId}/submit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (response.ok) return { ok: true };
    const refused = (await response.json()) as { error?: string };
    return { ok: false, error: refused.error };
  },

  // The same audited route as My account (PUT /api/profile/contact).
  async saveContact(contact) {
    return (await sendJson('/api/profile/contact', 'PUT', contact, authFetch)).ok;
  },

  async uploadFiles({ formId, fieldId }, files) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) throw new Error('You must be signed in to upload files');
    return Promise.all(files.map((file) => uploadBuildSheetFile(user.id, formId, fieldId, file)));
  },
};
