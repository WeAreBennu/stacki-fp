import { describe, it, expect, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FlowCurrentStep } from '@/components/flows/FlowCurrentStep';
import { FlowOutline, type OutlineItem } from '@/components/flows/FlowOutline';
import { FlowPageView } from '@/components/flows/FlowPageView';
import { FlowServicesView } from '@/components/flows/FlowServicesView';
import type { FlowPage } from '@/lib/flows/pages';
import type { Section } from '@/lib/flows/types';
import type { FormStep } from '@/lib/forms/types';
import { answersWith } from '../../lib/flows/fixtures';

const branchingRadioStep: FormStep = {
  id: 'order',
  title: 'Order',
  fields: [
    {
      id: 'payment_method',
      type: 'radio',
      label: 'How will you pay?',
      options: [
        { value: 'purchase_order', label: 'Purchase order' },
        { value: 'card_or_wire', label: 'Credit card or wire transfer' },
      ],
      validation: { required: true },
    },
    {
      id: 'assembly_type',
      type: 'checkbox',
      label: 'Assembly type',
      multiple: true,
      options: [
        { value: 'wire_bond', label: 'Wire bond' },
        { value: 'flip_chip', label: 'Flip chip' },
      ],
      validation: { required: true },
    },
  ],
};

const makePage = (key: Section['path'], steps: FormStep[], title = 'Order'): FlowPage => ({
  key,
  title,
  group: key === 'start' ? 'start' : key === 'ending' ? 'finish' : 'services',
  sections: [{ path: key, title, module: 'shared-start', steps, scope: { start: {}, furnished: {}, waferPrep: null } }],
});

const basePageProps = {
  formId: 'build-sheet',
  onChange: vi.fn(),
  saveDraft: { save: vi.fn(), saving: false },
  onDone: vi.fn(),
  isLast: false,
  submitting: false,
  showErrors: false,
};

describe('QA Batch 2: validation scroll/highlight (#285), back navigation (#264), sales rep contact (#217)', () => {
  it('#285 highlights missing radio/checkbox branching fields and scrolls to and focuses the first missing field', async () => {
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    const onNextBlocked = vi.fn();
    const page = makePage('start', [branchingRadioStep], 'Start');

    render(
      <FlowPageView
        {...basePageProps}
        page={page}
        answers={answersWith({})}
        branchingFields={new Set(['shared-start:order.payment_method', 'shared-start:order.assembly_type'])}
        onNextBlocked={onNextBlocked}
      />,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Next' }));

    expect(onNextBlocked).toHaveBeenCalledTimes(1);
    const firstRadio = screen.getByRole('radio', { name: 'Purchase order' });
    expect(firstRadio).toHaveAttribute('aria-invalid', 'true');
    expect(firstRadio.closest('[data-invalid="true"]')).not.toBeNull();
    expect(screen.getByRole('checkbox', { name: 'Wire bond' })).toHaveAttribute('aria-invalid', 'true');
    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'center' });
    expect(document.activeElement).toBe(firstRadio);
  });

  it('#285 re-scrolls to the first invalid field when Submit is clicked again on the last page', async () => {
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    const onDone = vi.fn();
    const page = makePage('ending', [branchingRadioStep], 'Shipping');

    render(
      <FlowPageView
        {...basePageProps}
        page={page}
        answers={answersWith({})}
        onDone={onDone}
        isLast={true}
        showErrors={true}
      />,
    );

    scrollIntoView.mockClear();
    await userEvent.click(screen.getByRole('button', { name: 'Submit' }));
    expect(onDone).toHaveBeenCalledTimes(1);
    expect(scrollIntoView).toHaveBeenCalledWith({ block: 'center' });
  });

  it('#285 highlights an empty required group and focuses its first control when Next is blocked', async () => {
    Element.prototype.scrollIntoView = vi.fn();
    const sealStep: FormStep = {
      id: 'seal',
      title: 'Seal',
      fields: [
        {
          id: 'seals',
          type: 'group',
          label: 'Seal methods',
          minRows: 1,
          children: [{ id: 'seal_method', type: 'select', label: 'Method', options: [{ value: 'none', label: 'None' }] }],
        },
      ],
    };
    const props = {
      ...basePageProps,
      page: makePage('start', [sealStep], 'Start'),
      branchingFields: new Set(['shared-start:seal.seals']),
    };
    const { rerender } = render(<FlowPageView {...props} answers={answersWith({})} />);
    const group = screen.getByRole('group', { name: 'Seal methods' });
    expect(group.closest('[data-invalid]')).toBeNull();

    await userEvent.click(screen.getByRole('button', { name: 'Next' }));

    const wrapper = group.closest('[data-invalid="true"]');
    expect(wrapper).toHaveClass('border-destructive/40');
    expect(screen.getByText('Seal methods is required')).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Method' })).toHaveFocus();

    const answered = answersWith({ start: { seal: { seals: [{ seal_method: 'none' }] } } });
    rerender(<FlowPageView {...props} answers={answered} />);
    expect(group.closest('[data-invalid]')).toBeNull();
  });

  it('#285 marks a file field with an error invalid and focuses it', () => {
    Element.prototype.scrollIntoView = vi.fn();
    const fileStep: FormStep = {
      id: 'files',
      title: 'Files',
      fields: [{ id: 'drawing', type: 'file', label: 'Drawing', validation: { required: true } }],
    };
    render(
      <FlowPageView {...basePageProps} page={makePage('ending', [fileStep])} answers={answersWith({})} isLast showErrors />,
    );
    const input = document.getElementById('drawing');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveFocus();
  });

  it('#264 disables Back while a submit is in flight', async () => {
    const onBack = vi.fn();
    const props = { ...basePageProps, page: makePage('ending', [branchingRadioStep]), answers: answersWith({}), onBack, isLast: true };
    const { rerender } = render(<FlowPageView {...props} submitting />);
    const back = screen.getByRole('button', { name: 'Back' });
    expect(back).toBeDisabled();
    await userEvent.click(back);
    expect(onBack).not.toHaveBeenCalled();

    rerender(<FlowPageView {...props} submitting={false} />);
    expect(back).toBeEnabled();
  });

  it('#264 renders a Back button on non-start FlowPageView and FlowServicesView and wires it from FlowCurrentStep', async () => {
    const onBack = vi.fn();
    const startPage = makePage('start', [branchingRadioStep], 'Start');
    const endingPage = makePage('ending', [branchingRadioStep], 'Shipping');

    const { rerender } = render(
      <FlowCurrentStep
        formId="build-sheet"
        pages={[startPage, endingPage]}
        answers={answersWith({})}
        position={{ section: 'start', step: 0 }}
        submitting={false}
        submitAttempted={false}
        confirm={vi.fn()}
        onChange={vi.fn()}
        saveDraft={{ save: vi.fn(), saving: false }}
        onBack={onBack}
        onNext={vi.fn()}
        onAddBuild={vi.fn()}
        onSubmit={vi.fn()}
      />,
    );
    expect(screen.queryByRole('button', { name: 'Back' })).not.toBeInTheDocument();

    rerender(
      <FlowCurrentStep
        formId="build-sheet"
        pages={[startPage, endingPage]}
        answers={answersWith({})}
        position={{ section: 'services', step: 0 }}
        submitting={false}
        submitAttempted={false}
        confirm={vi.fn()}
        onChange={vi.fn()}
        saveDraft={{ save: vi.fn(), saving: false }}
        onBack={onBack}
        onNext={vi.fn()}
        onAddBuild={vi.fn()}
        onSubmit={vi.fn()}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(onBack).toHaveBeenCalledTimes(1);

    rerender(
      <FlowCurrentStep
        formId="build-sheet"
        pages={[startPage, endingPage]}
        answers={answersWith({})}
        position={{ section: 'ending', step: 0 }}
        submitting={false}
        submitAttempted={false}
        confirm={vi.fn()}
        onChange={vi.fn()}
        saveDraft={{ save: vi.fn(), saving: false }}
        onBack={onBack}
        onNext={vi.fn()}
        onAddBuild={vi.fn()}
        onSubmit={vi.fn()}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Back' }));
    expect(onBack).toHaveBeenCalledTimes(2);
  });

  it('#264 FlowServicesView omits Back when onBack is not provided', () => {
    render(
      <FlowServicesView
        answers={answersWith({})}
        onChange={vi.fn()}
        confirm={vi.fn()}
        saveDraft={{ save: vi.fn(), saving: false }}
        onNext={vi.fn()}
      />,
    );
    expect(screen.queryByRole('button', { name: 'Back' })).not.toBeInTheDocument();
  });

  it('#217 shows the sales rep contact help line with a mailto link in FlowOutline', async () => {
    const items: OutlineItem[] = [
      { path: 'start', title: 'Start', status: 'in_progress' },
      { path: 'ending', title: 'Shipping', status: 'not_started' },
    ];
    render(<FlowOutline items={items} current="start" canJump={true} onJump={vi.fn()} />);

    const note = screen.getByText(/Contact your sales rep if you need help\./i);
    expect(note).toBeInTheDocument();
    const link = within(note.parentElement ?? note).getByRole('link', { name: 'sales@qptechnologies.com' });
    expect(link).toHaveAttribute('href', 'mailto:sales@qptechnologies.com');

    await userEvent.click(screen.getByRole('button', { name: 'Sections' }));
    const dialog = screen.getByRole('dialog', { name: 'Sections' });
    const drawerLink = within(dialog).getByRole('link', { name: 'sales@qptechnologies.com' });
    expect(drawerLink).toHaveAttribute('href', 'mailto:sales@qptechnologies.com');
  });
});
