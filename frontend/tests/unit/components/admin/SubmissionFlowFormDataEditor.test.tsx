// Editable flow (build sheet) form data (#251): every client answer becomes an
// input, through the same StepFields the client-facing wizard uses.

import { useState } from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { SubmissionFlowFormDataEditor } from '@/components/admin/SubmissionFlowFormDataEditor';
import { flowSectionsView } from '@/lib/flows/flowSectionsView';
import { BUILD_SHEET_FLOW } from '@/lib/flows/buildSheet';
import type { Build, FlowAnswers } from '@/lib/flows/types';
import type { FormDataErrors } from '@/lib/submissions/formDataErrors';
import { answersWith, testModules } from '../../lib/flows/fixtures';

const build = (id: string, name: string, overrides: Partial<Build> = {}): Build => ({
  id, name, type: 'standard', dieArrival: 'tape', modules: {}, ...overrides,
});

const choice = {
  id: 'finish', type: 'radio', label: 'Finish',
  options: [{ label: 'Gold', value: 'gold' }, { label: 'Tin', value: 'tin' }],
} as any;

function modulesWithChoice() {
  const modules = testModules();
  modules['standard-package'].steps[0].fields.push(choice);
  return modules;
}

interface EditorProps {
  answers: FlowAnswers;
  modules?: ReturnType<typeof testModules>;
  errors?: FormDataErrors;
  warnings?: unknown[];
  onChange?: (next: FlowAnswers) => void;
}

// Holds the answers as the dialog does, so an edit shows on the next render.
function Editor({ answers: initial, modules = testModules(), errors, warnings, onChange }: EditorProps) {
  const [answers, setAnswers] = useState(initial);
  const submission = {
    id: 's1', form_data: answers, rule_warnings: warnings, flow_sections: flowSectionsView(BUILD_SHEET_FLOW, modules, initial),
  } as any;
  return (
    <SubmissionFlowFormDataEditor
      submission={submission}
      modules={modules}
      errors={errors}
      onAnswersChange={(next) => {
        setAnswers(next);
        onChange?.(next);
      }}
    />
  );
}

describe('SubmissionFlowFormDataEditor', () => {
  it('renders an answer as an input and reports the edited answers', () => {
    const onChange = vi.fn();
    render(<Editor answers={answersWith({ start: { main: { note: 'Acme' } } })} onChange={onChange} />);

    const input = screen.getAllByLabelText(/^Note/)[0];
    expect(input).toHaveValue('Acme');
    fireEvent.change(input, { target: { value: 'Acme Edited' } });

    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ start: { main: { note: 'Acme Edited' } } }));
  });

  it('changes the second build, not the first, when its label is clicked', async () => {
    const onChange = vi.fn();
    render(<Editor answers={answersWith({ builds: [build('b1', 'Build 1'), build('b2', 'Build 2')] })} modules={modulesWithChoice()} onChange={onChange} />);

    await userEvent.click(screen.getAllByText('Gold')[1]);

    const [first, second] = (onChange.mock.lastCall![0] as FlowAnswers).builds;
    expect(first.modules).toEqual({});
    expect(second.modules.package).toEqual({ main: { finish: 'gold' } });
  });

  it('heads each build once, as the read-only view does', () => {
    render(<Editor answers={answersWith({ builds: [build('b1', 'Build 1'), build('b2', 'Build 2')] })} />);
    expect(screen.getByRole('heading', { level: 3, name: 'Build 1' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: 'Build 2' })).toBeInTheDocument();
    expect(screen.getAllByRole('heading', { level: 4, name: 'Die Info' })).toHaveLength(2);
  });

  it('gives every input on the page its own id', () => {
    const { container } = render(
      <Editor answers={answersWith({ builds: [build('b1', 'Build 1'), build('b2', 'Build 2')] })} modules={modulesWithChoice()} />,
    );
    const ids = Array.from(container.querySelectorAll('[id]')).map((element) => element.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('opens a section as soon as an edit calls for it', async () => {
    render(<Editor answers={answersWith({ builds: [build('b1', 'Build 1', { type: 'bgaFcCob' })] })} />);
    expect(screen.queryByRole('heading', { name: 'Bga Flip Chip' })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('checkbox', { name: 'Flip chip' }));

    expect(screen.getByRole('heading', { name: 'Bga Flip Chip' })).toBeInTheDocument();
  });

  it('keeps the services, the review flag and the checks at submit in view', () => {
    const warning = { ruleId: 'r1', key: 'main.note', severity: 'review', message: 'Check the note', section: 'start' };
    render(<Editor answers={answersWith({ builds: [build('b1', 'Build 1')] })} warnings={[warning]} />);

    expect(screen.getByText('Build 1: type')).toBeInTheDocument();
    expect(screen.getByText('Needs QP review')).toBeInTheDocument();
    expect(screen.getByText('Check the note')).toBeInTheDocument();
  });

  it('shows a refused answer next to its field, and one without a field at the top', () => {
    render(
      <Editor
        answers={answersWith({})}
        errors={{ start: { 'main.note': 'Note is required' }, services: { 'services.order': 'Choose a service' } }}
      />,
    );
    const [start, furnished] = screen.getAllByLabelText(/^Note/);
    expect(start).toHaveAttribute('aria-invalid', 'true');
    expect(furnished).toHaveAttribute('aria-invalid', 'false');
    expect(screen.getByText('Note is required')).toBeInTheDocument();
    expect(screen.getByText('Choose a service')).toBeInTheDocument();
  });

  it('renders the answers alone when the submission has no section view or warnings', () => {
    const submission = { id: 's1', form_data: answersWith({}) } as any;
    render(<SubmissionFlowFormDataEditor submission={submission} modules={testModules()} onAnswersChange={vi.fn()} />);
    expect(screen.getAllByLabelText(/^Note/).length).toBeGreaterThan(0);
    expect(screen.queryByText('Wafer prep')).not.toBeInTheDocument();
  });
});
