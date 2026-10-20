import { describe, it, expect, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { FormFileUpload } from '@/components/forms/FormFileUpload';

const createFile = (name: string, size: number): File => {
  const file = new File(['a'], name, { type: 'text/plain' });
  Object.defineProperty(file, 'size', { value: size });
  return file;
};

function setup(props: Partial<React.ComponentProps<typeof FormFileUpload>> = {}) {
  const onChange = vi.fn();
  render(<FormFileUpload label="Drawings" name="drawings" onChange={onChange} {...props} />);
  const input = screen.getByLabelText('Drawings file input');
  // The drop zone is the element wrapping the hidden file input.
  const zone = input.parentElement as HTMLElement;
  return { onChange, input, zone };
}

describe('FormFileUpload (coverage)', () => {
  it('highlights the drop zone while a file is dragged over it and clears it on leave', () => {
    const { zone } = setup();
    expect(zone.className).toContain('border-input');

    fireEvent.dragEnter(zone);
    expect(zone.className).toContain('border-primary bg-primary/5');

    fireEvent.dragLeave(zone);
    expect(zone.className).not.toContain('bg-primary/5');

    fireEvent.dragOver(zone);
    expect(zone.className).toContain('bg-primary/5');
  });

  it('accepts dropped files and clears the highlight', () => {
    const { zone, onChange } = setup({ multiple: true });
    const file = createFile('plan.pdf', 2048);

    fireEvent.dragEnter(zone);
    fireEvent.drop(zone, { dataTransfer: { files: [file] } });

    expect(onChange).toHaveBeenCalledWith([file]);
    expect(zone.className).not.toContain('bg-primary/5');
  });

  it('validates dropped files the same way as selected ones', () => {
    const { zone, onChange } = setup();

    fireEvent.drop(zone, { dataTransfer: { files: [createFile('a.pdf', 1), createFile('b.pdf', 1)] } });

    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByText('Only one file is allowed')).toBeInTheDocument();
  });

  it('ignores a drop with no files', () => {
    const { zone, onChange } = setup();

    fireEvent.drop(zone, { dataTransfer: { files: [] } });

    expect(onChange).not.toHaveBeenCalled();
  });

  it('accepts files under the size limit', () => {
    const { input, onChange } = setup({ maxSize: 4096 });
    const file = createFile('small.pdf', 1024);

    fireEvent.change(input, { target: { files: [file] } });

    expect(onChange).toHaveBeenCalledWith([file]);
    expect(screen.queryByText(/exceeds maximum size/)).not.toBeInTheDocument();
  });

  it('shows an empty file as 0 Bytes', () => {
    setup({ value: [createFile('empty.txt', 0)] });

    expect(screen.getByRole('list', { name: 'Uploaded files' })).toHaveTextContent('0 Bytes');
  });
});
