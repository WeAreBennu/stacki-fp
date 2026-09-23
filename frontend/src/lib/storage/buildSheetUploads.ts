// Uploads for 'file' form fields - goes through the anon client so storage
// RLS (each user scoped to their own folder) actually applies.

import { supabase } from '@/lib/db/supabase';
import type { UploadedFileRef } from '@/lib/forms/types';

const BUCKET = 'build-sheets';

export async function uploadBuildSheetFile(
  userId: string,
  formId: string,
  fieldId: string,
  file: File
): Promise<UploadedFileRef> {
  const path = `${userId}/${formId}/${fieldId}/${file.name}`;

  const { error } = await supabase.storage.from(BUCKET).upload(path, file, { upsert: true });

  if (error) {
    throw new Error(error.message);
  }

  return { path, name: file.name, size: file.size };
}
