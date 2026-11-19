import { describe, it, expect } from 'vitest';
import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'vitest-axe';
import { FormStep } from '@/components/forms/FormStep';
import type { FormStep as FormStepType } from '@/lib/forms/types';

const png = 'data:image/png;base64,iVBORw0KGgo=';

const step: FormStepType = {
  id: 'dicing',
  title: 'Dicing',
  help: { text: 'X index, Y index and street width:', image: { src: png, alt: 'Diagram of X index, Y index and street width' } },
  fields: [
    { id: 'finish', type: 'select', label: 'Lead finish', options: [{ label: 'Matte tin', value: 'tin' }, { label: 'Gold', value: 'gold' }] },
    {
      id: 'finish_note', type: 'info', label: 'About lead finish',
      help: { text: 'QP standard lead finish is matte tin.' },
      showIf: [{ field: 'dicing.finish', operator: 'eq', value: 'gold' }],
    },
    {
      id: 'street', type: 'number', label: 'Street width', allowUnsure: true, validation: { required: true },
      help: { text: 'The saw cut between dies.\n- at least 45 um\n- see [the guide](https://qp.example/guide)', image: { src: png, alt: 'Street width diagram' } },
    },
  ],
};

function Harness({ initial = {} }: { initial?: Record<string, unknown> }) {
  const [data, setData] = useState<Record<string, any>>(initial);
  return (
    <>
      <FormStep
        step={step}
        stepData={data}
        errors={{ street: 'Street width is required' }}
        onFieldChange={(id, value) => setData((d) => ({ ...d, [id]: value }))}
        context={{ formData: { dicing: data }, currentStep: 0 }}
      />
      <pre data-testid="data">{JSON.stringify(data)}</pre>
    </>
  );
}

const stored = () => JSON.parse(screen.getByTestId('data').textContent || '{}');

describe('field help (#122)', () => {
  it('shows step help with its image inline', () => {
    render(<Harness />);
    expect(screen.getByText('X index, Y index and street width:')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Diagram of X index, Y index and street width' })).toBeInTheDocument();
  });

  it('opens a field\'s rich help from a button, with a list, a link and an image', async () => {
    const user = userEvent.setup();
    const { container } = render(<Harness />);
    const button = screen.getByRole('button', { name: 'Help for Street width' });
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('link', { name: /the guide/ })).not.toBeInTheDocument();

    await user.click(button);
    expect(screen.getByRole('button', { name: 'Hide help for Street width' })).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('link', { name: 'the guide (opens in a new tab)' })).toHaveAttribute('href', 'https://qp.example/guide');
    expect(screen.getAllByRole('listitem').map((li) => li.textContent)).toEqual(['at least 45 um', 'see the guide (opens in a new tab)']);
    expect(screen.getByRole('img', { name: 'Street width diagram' })).toBeInTheDocument();
    expect((await axe(container)).violations).toEqual([]);

    await user.keyboard('{Enter}');
    expect(screen.getByRole('button', { name: 'Help for Street width' })).toHaveAttribute('aria-expanded', 'false');
  });

  it('shows an info block only while its condition holds', () => {
    const { unmount } = render(<Harness />);
    expect(screen.queryByText('About lead finish')).not.toBeInTheDocument();
    unmount();
    render(<Harness initial={{ finish: 'gold' }} />);
    expect(screen.getByRole('complementary', { name: 'About lead finish' })).toHaveTextContent('QP standard lead finish is matte tin.');
  });

  it('marks a field "not sure": disables it, hides its error, and can be undone', async () => {
    const user = userEvent.setup();
    const { container } = render(<Harness />);
    expect(screen.getByText('Street width is required')).toBeInTheDocument();
    await user.click(screen.getByRole('checkbox', { name: "I'm not sure, QP will help" }));
    expect(stored()).toEqual({ street__unsure: true });
    expect(screen.getByRole('spinbutton', { name: /Street width/ })).toBeDisabled();
    expect(screen.queryByText('Street width is required')).not.toBeInTheDocument();
    expect((await axe(container)).violations).toEqual([]);
    await user.click(screen.getByRole('checkbox', { name: "I'm not sure, QP will help" }));
    expect(stored()).toEqual({ street__unsure: false });
    expect(screen.getByRole('spinbutton', { name: /Street width/ })).toBeEnabled();
  });
});

describe('HelpContent', () => {
  it('shows an image-only help', async () => {
    const { HelpContent } = await import('@/components/forms/HelpContent');
    render(<HelpContent help={{ image: { src: png, alt: 'Only an image' } }} />);
    expect(screen.getByRole('img', { name: 'Only an image' })).toBeInTheDocument();
    expect(screen.queryByRole('paragraph')).not.toBeInTheDocument();
  });
});
