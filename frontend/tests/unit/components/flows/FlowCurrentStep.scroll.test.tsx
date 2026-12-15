import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { axe } from 'vitest-axe';
import { FlowCurrentStep } from '@/components/flows/FlowCurrentStep';
import type { FlowPage } from '@/lib/flows/pages';
import type { FlowPosition, Section } from '@/lib/flows/types';
import { answersWith } from '../../lib/flows/fixtures';

const section: Section = {
  path: 'build:b1:dieInfo',
  title: 'Die info',
  module: 'm',
  steps: [{ id: 'die', title: 'Die', fields: [{ id: 'note', type: 'text', label: 'Note', validation: { required: true } }] }],
  scope: { start: {}, furnished: {}, waferPrep: null },
};
const page: FlowPage = { key: section.path, title: 'Standard 1', group: 'services', sections: [section] };
const answers = answersWith({
  builds: [{ id: 'b1', type: 'standard', name: 'Standard 1', dieArrival: 'tape', modules: {} }],
});

const at = (path: FlowPosition['section']): FlowPosition => ({ section: path, step: 0 });

function props(position: FlowPosition, submitAttempted = false) {
  return {
    formId: 'build-sheet', pages: [page], answers, position, submitting: false, submitAttempted,
    confirm: vi.fn(), onChange: vi.fn(), saveDraft: { save: vi.fn(), saving: false }, onBack: vi.fn(), onNext: vi.fn(), onAddBuild: vi.fn(), onSubmit: vi.fn(),
  };
}

describe('FlowCurrentStep scroll and focus', () => {
  let scrollIntoView: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView as unknown as Element['scrollIntoView'];
  });

  it('leaves scroll and focus alone when the runner first opens', () => {
    render(<FlowCurrentStep {...props(at('services'))} />);
    expect(scrollIntoView).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(document.body);
  });

  it('scrolls up and focuses the new heading after moving to another section', () => {
    const { rerender } = render(<FlowCurrentStep {...props(at('services'))} />);
    rerender(<FlowCurrentStep {...props(at(page.key))} />);
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(screen.getByRole('heading', { level: 2, name: 'Standard 1' }));
  });

  it('focuses the add-another-build heading when that step opens', () => {
    const { rerender } = render(<FlowCurrentStep {...props(at(page.key))} />);
    rerender(<FlowCurrentStep {...props(at('addBuild'))} />);
    expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'Add another build?' }));
  });

  it('does not scroll again while the section stays the same', () => {
    const { rerender } = render(<FlowCurrentStep {...props(at('services'))} />);
    rerender(<FlowCurrentStep {...props(at(page.key))} />);
    rerender(<FlowCurrentStep {...props({ section: page.key, step: 1 })} />);
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
  });

  it('keeps focus on the first invalid field after a failed submit jumps here', () => {
    const { rerender } = render(<FlowCurrentStep {...props(at('services'), true)} />);
    rerender(<FlowCurrentStep {...props(at(page.key), true)} />);
    expect(scrollIntoView.mock.contexts, 'only the field is scrolled to').toEqual([document.activeElement]);
    expect(document.activeElement).toBe(screen.getByRole('textbox', { name: /Note/ }));
  });

  it('has no axe violations after focus moves to the heading', async () => {
    const { container, rerender } = render(<FlowCurrentStep {...props(at('services'))} />);
    rerender(<FlowCurrentStep {...props(at(page.key))} />);
    expect((await axe(container)).violations).toEqual([]);
  });
});
