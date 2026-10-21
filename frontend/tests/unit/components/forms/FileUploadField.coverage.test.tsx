import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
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

const singleField: FormField = { id: 'photo', type: 'file', label: 'Photo' };
const multiField: FormField = { id: 'photos', type: 'file', label: 'Photos', multiple: true };

const a = { path: 'user-1/form-1/photos/a.png', name: 'a.png', size: 1 };
const b = { path: 'user-1/form-1/photos/b.png', name: 'b.png', size: 2 };

describe('FileUploadField (coverage)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(supabase.auth.getUser).mockResolvedValue({
      data: { user: { id: 'user-1' } },
    } as any);
  });

  it('lists every file of a multiple-file value and removes only the clicked one', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();

    render(<FileUploadField field={multiField} value={[a, b]} onChange={onChange} formId="form-1" />);

    expect(screen.getByText('a.png')).toBeInTheDocument();
    expect(screen.getByText('b.png')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Remove a.png' }));
    expect(onChange).toHaveBeenCalledWith([b]);
  });

  it('does nothing when the file dialog is closed without a selection', () => {
    const onChange = vi.fn();

    render(<FileUploadField field={singleField} value={null} onChange={onChange} formId="form-1" />);
    const input = screen.getByLabelText('Photo');
    fireEvent.change(input, { target: { files: [] } });

    expect(uploadBuildSheetFile).not.toHaveBeenCalled();
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.queryByText('Uploading...')).not.toBeInTheDocument();
  });

  it('does nothing when the change event carries no file list', () => {
    const onChange = vi.fn();

    render(<FileUploadField field={singleField} value={null} onChange={onChange} formId="form-1" />);
    fireEvent.change(screen.getByLabelText('Photo'), { target: { files: null } });

    expect(uploadBuildSheetFile).not.toHaveBeenCalled();
    expect(onChange).not.toHaveBeenCalled();
  });

  it('shows a generic error when the upload rejects with a non-Error value', async () => {
    const user = userEvent.setup();
    vi.mocked(uploadBuildSheetFile).mockRejectedValue('storage offline');
    const onChange = vi.fn();

    render(<FileUploadField field={singleField} value={null} onChange={onChange} formId="form-1" />);
    await user.upload(screen.getByLabelText('Photo'), new File(['x'], 'a.png'));

    expect(await screen.findByText('Failed to upload file')).toBeInTheDocument();
    expect(screen.getByLabelText('Photo')).toHaveAttribute('aria-invalid', 'true');
    expect(onChange).not.toHaveBeenCalled();
  });

  it('disables the input while an upload is in flight', async () => {
    const user = userEvent.setup();
    let resolve!: (v: typeof a) => void;
    vi.mocked(uploadBuildSheetFile).mockReturnValue(new Promise((r) => { resolve = r; }));
    const onChange = vi.fn();

    render(<FileUploadField field={singleField} value={null} onChange={onChange} formId="form-1" />);
    await user.upload(screen.getByLabelText('Photo'), new File(['x'], 'a.png'));

    expect(await screen.findByText('Uploading...')).toBeInTheDocument();
    expect(screen.getByLabelText('Photo')).toBeDisabled();
    resolve(a);
    await waitFor(() => expect(onChange).toHaveBeenCalledWith(a));
    expect(screen.getByLabelText('Photo')).not.toBeDisabled();
  });
});
