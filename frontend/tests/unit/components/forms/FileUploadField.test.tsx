import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FileUploadField } from '@/components/forms/FileUploadField';
import type { FormField } from '@/lib/forms/types';

vi.mock('@/lib/db/supabase', () => ({
  supabase: {
    auth: {
      getUser: vi.fn(),
    },
  },
}));

vi.mock('@/lib/storage/buildSheetUploads', () => ({
  uploadBuildSheetFile: vi.fn(),
}));

vi.mock('@/lib/storage/confidentialUploads', () => ({
  uploadConfidentialFile: vi.fn(),
}));

import { supabase } from '@/lib/db/supabase';
import { uploadBuildSheetFile } from '@/lib/storage/buildSheetUploads';
import { uploadConfidentialFile } from '@/lib/storage/confidentialUploads';

const singleField: FormField = { id: 'photo', type: 'file', label: 'Photo' };
const multiField: FormField = { id: 'photos', type: 'file', label: 'Photos', multiple: true };

function makeFile(name: string) {
  return new File(['x'], name, { type: 'text/plain' });
}

describe('FileUploadField', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(supabase.auth.getUser).mockResolvedValue({
      data: { user: { id: 'user-1' } },
    } as any);
  });

  it('uploads a single selected file and calls onChange with its metadata', async () => {
    const user = userEvent.setup();
    vi.mocked(uploadBuildSheetFile).mockResolvedValue({ path: 'user-1/form-1/photo/a.png', name: 'a.png', size: 3 });
    const onChange = vi.fn();

    render(<FileUploadField field={singleField} value={null} onChange={onChange} formId="form-1" />);

    const input = screen.getByLabelText(/photo/i);
    await user.upload(input, makeFile('a.png'));

    await waitFor(() =>
      expect(onChange).toHaveBeenCalledWith({ path: 'user-1/form-1/photo/a.png', name: 'a.png', size: 3 })
    );
    expect(uploadBuildSheetFile).toHaveBeenCalledWith('user-1', 'form-1', 'photo', expect.any(File));
  });

  it('uploads multiple selected files and calls onChange with an array', async () => {
    const user = userEvent.setup();
    vi.mocked(uploadBuildSheetFile)
      .mockResolvedValueOnce({ path: 'user-1/form-1/photos/a.png', name: 'a.png', size: 1 })
      .mockResolvedValueOnce({ path: 'user-1/form-1/photos/b.png', name: 'b.png', size: 2 });
    const onChange = vi.fn();

    render(<FileUploadField field={multiField} value={null} onChange={onChange} formId="form-1" />);

    const input = screen.getByLabelText(/photos/i);
    await user.upload(input, [makeFile('a.png'), makeFile('b.png')]);

    await waitFor(() =>
      expect(onChange).toHaveBeenCalledWith([
        { path: 'user-1/form-1/photos/a.png', name: 'a.png', size: 1 },
        { path: 'user-1/form-1/photos/b.png', name: 'b.png', size: 2 },
      ])
    );
  });

  it('shows an error and does not upload when the user is not signed in', async () => {
    const user = userEvent.setup();
    vi.mocked(supabase.auth.getUser).mockResolvedValue({ data: { user: null } } as any);
    const onChange = vi.fn();

    render(<FileUploadField field={singleField} value={null} onChange={onChange} formId="form-1" />);
    await user.upload(screen.getByLabelText(/photo/i), makeFile('a.png'));

    await waitFor(() => expect(screen.getByText(/signed in/i)).toBeInTheDocument());
    expect(uploadBuildSheetFile).not.toHaveBeenCalled();
    expect(onChange).not.toHaveBeenCalled();
  });

  it('shows an error when the upload fails', async () => {
    const user = userEvent.setup();
    vi.mocked(uploadBuildSheetFile).mockRejectedValue(new Error('Payload too large'));
    const onChange = vi.fn();

    render(<FileUploadField field={singleField} value={null} onChange={onChange} formId="form-1" />);
    await user.upload(screen.getByLabelText(/photo/i), makeFile('a.png'));

    await waitFor(() => expect(screen.getByText('Payload too large')).toBeInTheDocument());
    expect(onChange).not.toHaveBeenCalled();
  });

  it('shows an error instead of uploading when formId is not available yet', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(<FileUploadField field={singleField} value={null} onChange={onChange} />);
    await user.upload(screen.getByLabelText(/photo/i), makeFile('a.png'));

    await waitFor(() => expect(screen.getByText(/not ready/i)).toBeInTheDocument());
    expect(uploadBuildSheetFile).not.toHaveBeenCalled();
  });

  it('lists already-uploaded files and removes one on click', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const existing = { path: 'user-1/form-1/photo/a.png', name: 'a.png', size: 3 };

    render(<FileUploadField field={singleField} value={existing} onChange={onChange} formId="form-1" />);

    expect(screen.getByText('a.png')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /remove a\.png/i }));
    expect(onChange).toHaveBeenCalledWith(null);
  });

  it('sends confidential uploads through the encrypting API, never straight to storage', async () => {
    const user = userEvent.setup();
    const ref = { path: 'user-1/form-1/drawing/x.enc', name: 'd.pdf', size: 1, encrypted: true };
    vi.mocked(uploadConfidentialFile).mockResolvedValue(ref);
    const onChange = vi.fn();
    const field: FormField = { id: 'drawing', type: 'file', label: 'Drawing', confidential: true };

    render(<FileUploadField field={field} value={null} onChange={onChange} formId="form-1" />);
    await user.upload(screen.getByLabelText(/drawing/i), makeFile('d.pdf'));

    await waitFor(() => expect(onChange).toHaveBeenCalledWith(ref));
    expect(uploadConfidentialFile).toHaveBeenCalledWith('form-1', 'drawing', expect.any(File));
    expect(uploadBuildSheetFile).not.toHaveBeenCalled();
    expect(supabase.auth.getUser).not.toHaveBeenCalled();
  });
});
