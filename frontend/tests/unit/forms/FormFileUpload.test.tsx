import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import { FormFileUpload } from '@/components/forms/FormFileUpload';

describe('FormFileUpload', () => {
  const defaultProps = {
    label: 'Upload Files',
    name: 'fileUpload',
    value: [],
    onChange: vi.fn(),
  };

  const createFile = (name: string, size: number, type: string = 'text/plain'): File => {
    const file = new File(['a'.repeat(size)], name, { type });
    Object.defineProperty(file, 'size', { value: size });
    return file;
  };

  it('should render with label', () => {
    render(<FormFileUpload {...defaultProps} />);
    expect(screen.getByText('Upload Files')).toBeInTheDocument();
  });

  it('should render upload button', () => {
    render(<FormFileUpload {...defaultProps} />);
    expect(screen.getByRole('button', { name: /upload a file/i })).toBeInTheDocument();
  });

  it('should render upload button with plural text when multiple', () => {
    render(<FormFileUpload {...defaultProps} multiple />);
    expect(screen.getByRole('button', { name: /upload files/i })).toBeInTheDocument();
  });

  it('should show drag and drop text', () => {
    render(<FormFileUpload {...defaultProps} />);
    expect(screen.getByText(/or drag and drop/i)).toBeInTheDocument();
  });

  it('should show accepted file types when provided', () => {
    render(<FormFileUpload {...defaultProps} accept=".pdf,.doc" />);
    expect(screen.getByText('.pdf, .doc')).toBeInTheDocument();
  });

  it('should show max file size when provided', () => {
    const maxSize = 5 * 1024 * 1024;
    render(<FormFileUpload {...defaultProps} maxSize={maxSize} />);
    expect(screen.getByText(/Max size: 5 MB/i)).toBeInTheDocument();
  });

  it('should call onChange when file is selected', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<FormFileUpload {...defaultProps} onChange={onChange} />);

    const file = createFile('test.txt', 1024);
    const input = screen.getByLabelText(/upload files file input/i) as HTMLInputElement;

    await user.upload(input, file);

    expect(onChange).toHaveBeenCalledWith([file]);
  });

  it('should handle multiple file selection', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<FormFileUpload {...defaultProps} multiple onChange={onChange} />);

    const file1 = createFile('test1.txt', 1024);
    const file2 = createFile('test2.txt', 2048);
    const input = screen.getByLabelText(/upload files file input/i) as HTMLInputElement;

    await user.upload(input, [file1, file2]);

    expect(onChange).toHaveBeenCalledWith([file1, file2]);
  });

  it('should reject multiple files when multiple is false', async () => {
    const onChange = vi.fn();
    render(<FormFileUpload {...defaultProps} multiple={false} onChange={onChange} />);

    const file1 = createFile('test1.txt', 1024);
    const file2 = createFile('test2.txt', 2048);
    const input = screen.getByLabelText(/upload files file input/i) as HTMLInputElement;

    const dataTransfer = new DataTransfer();
    dataTransfer.items.add(file1);
    dataTransfer.items.add(file2);
    
    Object.defineProperty(input, 'files', {
      value: dataTransfer.files,
      writable: false,
    });

    input.dispatchEvent(new Event('change', { bubbles: true }));

    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByText('Only one file is allowed')).toBeInTheDocument();
  });

  it('should reject files exceeding max size', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const maxSize = 1024;
    render(<FormFileUpload {...defaultProps} maxSize={maxSize} onChange={onChange} />);

    const file = createFile('large.txt', 2048);
    const input = screen.getByLabelText(/upload files file input/i) as HTMLInputElement;

    await user.upload(input, file);

    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByText(/exceeds maximum size/i)).toBeInTheDocument();
  });

  it('should reject files exceeding max file count', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<FormFileUpload {...defaultProps} multiple maxFiles={2} onChange={onChange} />);

    const files = [
      createFile('test1.txt', 1024),
      createFile('test2.txt', 1024),
      createFile('test3.txt', 1024),
    ];
    const input = screen.getByLabelText(/upload files file input/i) as HTMLInputElement;

    await user.upload(input, files);

    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByText('Maximum 2 files allowed')).toBeInTheDocument();
  });

  it('should display uploaded files', () => {
    const files = [createFile('test.txt', 1024)];
    render(<FormFileUpload {...defaultProps} value={files} />);

    expect(screen.getByText('test.txt')).toBeInTheDocument();
    expect(screen.getByText('1 KB')).toBeInTheDocument();
  });

  it('should display multiple uploaded files', () => {
    const files = [
      createFile('test1.txt', 1024),
      createFile('test2.pdf', 2048),
    ];
    render(<FormFileUpload {...defaultProps} value={files} />);

    expect(screen.getByText('test1.txt')).toBeInTheDocument();
    expect(screen.getByText('test2.pdf')).toBeInTheDocument();
  });

  it('should remove file when remove button is clicked', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const files = [
      createFile('test1.txt', 1024),
      createFile('test2.txt', 2048),
    ];
    render(<FormFileUpload {...defaultProps} value={files} onChange={onChange} />);

    const removeButton = screen.getByRole('button', { name: /remove test1.txt/i });
    await user.click(removeButton);

    expect(onChange).toHaveBeenCalledWith([files[1]]);
  });

  it('should format file sizes correctly', () => {
    const files = [
      createFile('bytes.txt', 500),
      createFile('kb.txt', 1024),
      createFile('mb.txt', 1024 * 1024),
    ];
    render(<FormFileUpload {...defaultProps} value={files} />);

    expect(screen.getByText('500 Bytes')).toBeInTheDocument();
    expect(screen.getByText('1 KB')).toBeInTheDocument();
    expect(screen.getByText('1 MB')).toBeInTheDocument();
  });

  it('should show required asterisk when required', () => {
    render(<FormFileUpload {...defaultProps} required />);
    expect(screen.getByText('*')).toBeInTheDocument();
  });

  it('should show help text when provided', () => {
    render(<FormFileUpload {...defaultProps} helpText="Upload your documents" />);
    const helpButton = screen.getByRole('button', { name: /help/i });
    expect(helpButton).toBeInTheDocument();
  });

  it('should show error message when provided', () => {
    render(<FormFileUpload {...defaultProps} error="Upload failed" />);
    expect(screen.getByText('Upload failed')).toBeInTheDocument();
  });

  it('should show validation error over prop error', () => {
    render(<FormFileUpload {...defaultProps} error="Prop error" multiple={false} />);

    const file1 = createFile('test1.txt', 1024);
    const file2 = createFile('test2.txt', 2048);
    const input = screen.getByLabelText(/upload files file input/i) as HTMLInputElement;

    const dataTransfer = new DataTransfer();
    dataTransfer.items.add(file1);
    dataTransfer.items.add(file2);
    
    Object.defineProperty(input, 'files', {
      value: dataTransfer.files,
      writable: false,
    });

    input.dispatchEvent(new Event('change', { bubbles: true }));

    expect(screen.getByText('Only one file is allowed')).toBeInTheDocument();
    expect(screen.queryByText('Prop error')).not.toBeInTheDocument();
  });

  it('should clear validation error when valid files are uploaded', () => {
    const onChange = vi.fn();
    render(<FormFileUpload {...defaultProps} multiple={false} onChange={onChange} />);

    const input = screen.getByLabelText(/upload files file input/i) as HTMLInputElement;

    const dataTransfer1 = new DataTransfer();
    dataTransfer1.items.add(createFile('test1.txt', 1024));
    dataTransfer1.items.add(createFile('test2.txt', 1024));
    
    Object.defineProperty(input, 'files', {
      value: dataTransfer1.files,
      writable: true,
    });
    input.dispatchEvent(new Event('change', { bubbles: true }));
    expect(screen.getByText('Only one file is allowed')).toBeInTheDocument();

    const validFile = createFile('valid.txt', 1024);
    const dataTransfer2 = new DataTransfer();
    dataTransfer2.items.add(validFile);
    
    Object.defineProperty(input, 'files', {
      value: dataTransfer2.files,
      writable: true,
    });
    input.dispatchEvent(new Event('change', { bubbles: true }));
    
    expect(screen.queryByText('Only one file is allowed')).not.toBeInTheDocument();
    expect(onChange).toHaveBeenCalledWith([validFile]);
  });

  it('should have proper ARIA labels', () => {
    const files = [createFile('test.txt', 1024)];
    render(<FormFileUpload {...defaultProps} value={files} />);

    expect(screen.getByRole('list', { name: /uploaded files/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /remove test.txt/i })).toBeInTheDocument();
  });

  it('should handle empty file list', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<FormFileUpload {...defaultProps} onChange={onChange} />);

    const input = screen.getByLabelText(/upload files file input/i) as HTMLInputElement;
    
    Object.defineProperty(input, 'files', {
      value: null,
      writable: true,
    });
    
    await user.click(screen.getByRole('button', { name: /upload a file/i }));

    expect(onChange).not.toHaveBeenCalled();
  });

  it('should open file dialog when upload button is clicked', async () => {
    const user = userEvent.setup();
    render(<FormFileUpload {...defaultProps} />);

    const uploadButton = screen.getByRole('button', { name: /upload a file/i });
    const input = screen.getByLabelText(/upload files file input/i) as HTMLInputElement;

    const clickSpy = vi.spyOn(input, 'click');
    await user.click(uploadButton);

    expect(clickSpy).toHaveBeenCalled();
  });

  it('should disable input, button, and drag-and-drop and show disabledReason when disabled', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(
      <FormFileUpload
        {...defaultProps}
        onChange={onChange}
        disabled
        disabledReason="File uploads are disabled for ITAR builds."
      />,
    );

    const input = screen.getByLabelText(/upload files file input/i) as HTMLInputElement;
    const uploadButton = screen.getByRole('button', { name: /upload a file/i });
    const reason = screen.getByText('File uploads are disabled for ITAR builds.');

    expect(input).toBeDisabled();
    expect(uploadButton).toBeDisabled();
    expect(reason).toBeInTheDocument();
    expect(input).toHaveAttribute('aria-describedby', reason.id);

    const dropzone = input.parentElement as HTMLElement;
    const file = createFile('test.txt', 512);
    const dataTransfer = new DataTransfer();
    dataTransfer.items.add(file);

    dropzone.dispatchEvent(new Event('dragenter', { bubbles: true }));
    const dropEvent = new Event('drop', { bubbles: true });
    Object.defineProperty(dropEvent, 'dataTransfer', { value: dataTransfer });
    dropzone.dispatchEvent(dropEvent);

    await user.click(uploadButton);
    expect(onChange).not.toHaveBeenCalled();
  });
});
