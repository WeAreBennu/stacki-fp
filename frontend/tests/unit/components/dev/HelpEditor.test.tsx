import { describe, it, expect, vi } from 'vitest';
import { useState } from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'vitest-axe';
import { HelpEditor, withHelp } from '@/components/dev/HelpEditor';
import { FieldEditorHelp } from '@/components/dev/FieldEditorHelp';
import { StepEditor } from '@/components/dev/StepEditor';
import type { FieldHelp, FormField } from '@/lib/forms/types';

function Harness({ onSaved, initial }: { onSaved: (help: FieldHelp | undefined) => void; initial?: FieldHelp }) {
  const [help, setHelp] = useState<FieldHelp | undefined>(initial);
  return <HelpEditor idBase="street" textLabel="Help" help={help} onChange={(h) => { setHelp(h); onSaved(h); }} />;
}

const png = new File([new Uint8Array([137, 80, 78, 71])], 'diagram.png', { type: 'image/png' });

describe('HelpEditor (#122)', () => {
  it('edits the text and clears it back to no help', async () => {
    const user = userEvent.setup();
    const onSaved = vi.fn();
    render(<Harness onSaved={onSaved} />);
    await user.type(screen.getByLabelText('Help'), 'A');
    expect(onSaved).toHaveBeenLastCalledWith({ text: 'A' });
    await user.clear(screen.getByLabelText('Help'));
    expect(onSaved).toHaveBeenLastCalledWith(undefined);
  });

  it('uploads an image, requires its alt text, and removes it', async () => {
    const user = userEvent.setup();
    const onSaved = vi.fn();
    const { container } = render(<Harness onSaved={onSaved} />);
    await user.upload(screen.getByLabelText('Help image'), png);
    await waitFor(() => expect(onSaved).toHaveBeenLastCalledWith({ image: { src: expect.stringMatching(/^data:image\/png;base64,/), alt: '' } }));
    expect(screen.getByLabelText('Alt text (required)')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText('Describe the image for screen reader users.')).toBeInTheDocument();

    await user.type(screen.getByLabelText('Alt text (required)'), 'Street width diagram');
    expect(screen.getByLabelText('Alt text (required)')).toHaveAttribute('aria-invalid', 'false');
    expect(screen.getByRole('img', { name: 'Street width diagram' })).toBeInTheDocument();
    expect((await axe(container)).violations).toEqual([]);

    await user.upload(screen.getByLabelText('Help image'), png);
    await waitFor(() => expect(onSaved.mock.lastCall![0].image.alt).toBe('Street width diagram'));

    await user.click(screen.getByRole('button', { name: 'Remove image' }));
    expect(onSaved).toHaveBeenLastCalledWith(undefined);
  });

  it('refuses an image that is too large and ignores an empty pick', async () => {
    const user = userEvent.setup();
    const onSaved = vi.fn();
    render(<Harness onSaved={onSaved} />);
    const big = new File([new Uint8Array(600_000)], 'big.png', { type: 'image/png' });
    await user.upload(screen.getByLabelText('Help image'), big);
    expect(await screen.findByRole('alert')).toHaveTextContent('The image is too large');
    expect(onSaved).not.toHaveBeenCalled();
    await user.upload(screen.getByLabelText('Help image'), []);
    expect(onSaved).not.toHaveBeenCalled();
  });

  it('sets and clears the help of an item', () => {
    const step: { id: string; help?: FieldHelp } = { id: 's' };
    expect(withHelp(step, { text: 'x' })).toEqual({ id: 's', help: { text: 'x' } });
    expect(withHelp({ ...step, help: { text: 'x' } }, undefined)).toEqual({ id: 's' });
  });
});

describe('FieldEditorHelp (#122)', () => {
  const field: FormField = { id: 'pad', type: 'number', label: 'Pad' };

  it('turns "I\'m not sure" on and off for a top-level field', async () => {
    const user = userEvent.setup();
    const onUpdate = vi.fn();
    const { rerender } = render(<FieldEditorHelp field={field} nested={false} onUpdate={onUpdate} />);
    await user.click(screen.getByRole('checkbox', { name: /Offer "I'm not sure"/ }));
    expect(onUpdate).toHaveBeenLastCalledWith({ ...field, allowUnsure: true });
    rerender(<FieldEditorHelp field={{ ...field, allowUnsure: true }} nested={false} onUpdate={onUpdate} />);
    await user.click(screen.getByRole('checkbox', { name: /Offer "I'm not sure"/ }));
    expect(onUpdate).toHaveBeenLastCalledWith(field);
    await user.type(screen.getByLabelText('Help shown behind a Help button'), 'x');
    expect(onUpdate).toHaveBeenLastCalledWith({ ...field, allowUnsure: true, help: { text: 'x' } });
  });

  it('edits an info block\'s content and offers no "not sure" for it, groups or children', () => {
    const { rerender } = render(<FieldEditorHelp field={{ id: 'i', type: 'info', label: 'I' }} nested={false} onUpdate={vi.fn()} />);
    expect(screen.getByLabelText('Content')).toBeInTheDocument();
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
    rerender(<FieldEditorHelp field={{ id: 'g', type: 'group', label: 'G' }} nested={false} onUpdate={vi.fn()} />);
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
    rerender(<FieldEditorHelp field={field} nested onUpdate={vi.fn()} />);
    expect(screen.queryByRole('checkbox')).not.toBeInTheDocument();
  });
});

describe('StepEditor section help (#122)', () => {
  it('edits the section help', async () => {
    const user = userEvent.setup();
    const onUpdate = vi.fn();
    const step = { id: 'dicing', title: 'Dicing', fields: [] };
    render(<StepEditor step={step} stepNumber={1} totalSteps={1} allSteps={[step]} onUpdate={onUpdate} onDelete={vi.fn()} onMoveUp={vi.fn()} onMoveDown={vi.fn()} />);
    await user.type(screen.getByLabelText('Section help'), 'S');
    expect(onUpdate).toHaveBeenLastCalledWith({ ...step, help: { text: 'S' } });
  });
});

describe('HelpEditor read failure', () => {
  it('says when the image cannot be read', async () => {
    class FailingReader {
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      error = new Error('unreadable');
      readAsDataURL() { setTimeout(() => this.onerror?.()); }
    }
    vi.stubGlobal('FileReader', FailingReader);
    const user = userEvent.setup();
    const onSaved = vi.fn();
    render(<Harness onSaved={onSaved} />);
    await user.upload(screen.getByLabelText('Help image'), png);
    expect(await screen.findByRole('alert')).toHaveTextContent('The image could not be read');
    expect(onSaved).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });
});
