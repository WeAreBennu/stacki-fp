import { describe, it, expect, vi, beforeEach } from 'vitest';

const mockUpload = vi.hoisted(() => vi.fn());
vi.mock('@/lib/db/supabase', () => ({
  supabase: {
    storage: {
      from: vi.fn(() => ({ upload: mockUpload })),
    },
  },
}));

import { supabase } from '@/lib/db/supabase';
import { uploadBuildSheetFile } from '@/lib/storage/buildSheetUploads';

function makeFile(name: string, content = 'hello', type = 'text/plain') {
  return new File([content], name, { type });
}

describe('uploadBuildSheetFile', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('uploads to the build-sheets bucket under user/form/field/filename', async () => {
    mockUpload.mockResolvedValue({ data: { path: 'user-1/form-1/photo/spec.pdf' }, error: null });
    const file = makeFile('spec.pdf');

    const result = await uploadBuildSheetFile('user-1', 'form-1', 'photo', file);

    expect(supabase.storage.from).toHaveBeenCalledWith('build-sheets');
    expect(mockUpload).toHaveBeenCalledWith('user-1/form-1/photo/spec.pdf', file, { upsert: true });
    expect(result).toEqual({ path: 'user-1/form-1/photo/spec.pdf', name: 'spec.pdf', size: file.size });
  });

  it('throws when the upload fails', async () => {
    mockUpload.mockResolvedValue({ data: null, error: { message: 'Payload too large' } });
    const file = makeFile('huge.pdf');

    await expect(uploadBuildSheetFile('user-1', 'form-1', 'photo', file)).rejects.toThrow(
      'Payload too large'
    );
  });
});
