// Files uploaded to confidential (ITAR controlled) file fields. The server
// encrypts them before they reach Supabase Storage, so the bucket only holds
// ciphertext under a random name (<user>/<form>/<field>/<uuid>.enc): not even
// the original file name is stored in the clear. The file name and type live
// in the field's value, which is itself encrypted in form_data.

import { createServerClient } from '@/lib/db/supabase';
import type { UploadedFileRef } from '@/lib/forms/types';
import { decryptBytes, encryptBytes } from './cipher';

const BUCKET = 'build-sheets';
export const MAX_CONFIDENTIAL_FILE_BYTES = 25 * 1024 * 1024;

const context = (formId: string, fieldId: string, path: string) => `${formId}:${fieldId}:${path}`;

export function confidentialFolder(userId: string, formId: string, fieldId: string): string {
  return `${userId}/${formId}/${fieldId}/`;
}

export async function storeConfidentialFile(
  userId: string,
  formId: string,
  fieldId: string,
  file: File
): Promise<UploadedFileRef> {
  const path = `${confidentialFolder(userId, formId, fieldId)}${crypto.randomUUID()}.enc`;
  const sealed = await encryptBytes(new Uint8Array(await file.arrayBuffer()), context(formId, fieldId, path));

  const { error } = await createServerClient()
    .storage.from(BUCKET)
    .upload(path, sealed, { contentType: 'application/octet-stream', upsert: false });
  if (error) throw new Error(`Failed to store file: ${error.message}`);

  return { path, name: file.name, size: file.size, type: file.type || 'application/octet-stream', encrypted: true };
}

export async function readConfidentialFile(
  ref: UploadedFileRef,
  formId: string,
  fieldId: string
): Promise<Uint8Array<ArrayBuffer>> {
  const { data, error } = await createServerClient().storage.from(BUCKET).download(ref.path);
  if (error || !data) throw new Error(`Failed to read file: ${error?.message ?? 'empty'}`);
  return decryptBytes(new Uint8Array(await data.arrayBuffer()), context(formId, fieldId, ref.path));
}
