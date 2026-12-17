import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FlowServicesView } from '@/components/flows/FlowServicesView';
import { emptyAnswers } from '@/lib/flows/answers';

describe('FlowServicesView', () => {
  it('has Save Draft in place of Back', async () => {
    const save = vi.fn();
    render(
      <FlowServicesView answers={emptyAnswers()} onChange={vi.fn()} confirm={vi.fn()}
        saveDraft={{ save, saving: false }} onNext={vi.fn()} />,
    );
    expect(screen.queryByRole('button', { name: 'Back' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Save Draft' }));
    expect(save).toHaveBeenCalledTimes(1);
  });

  it('omits Save Draft when saveDraft is not provided', () => {
    render(
      <FlowServicesView answers={emptyAnswers()} onChange={vi.fn()} confirm={vi.fn()} onNext={vi.fn()} />,
    );
    expect(screen.queryByRole('button', { name: 'Save Draft' })).not.toBeInTheDocument();
  });
});
