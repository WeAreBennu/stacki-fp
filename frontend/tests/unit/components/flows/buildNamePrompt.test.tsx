import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { FlowServicesView } from '@/components/flows/FlowServicesView';
import type { FlowAnswers } from '@/lib/flows/types';
import { answersWith } from '../../lib/flows/fixtures';

function Harness({ onNext }: { onNext(): void }) {
  const [answers, setAnswers] = useState<FlowAnswers>(answersWith({}));
  return (
    <FlowServicesView
      answers={answers} onChange={setAnswers} onNext={onNext}
      confirm={async () => true} saveDraft={{ save: vi.fn(), saving: false }}
    />
  );
}

describe('build name prompt', () => {
  it('asks for a name without an error until Next is pressed', async () => {
    const user = userEvent.setup();
    const onNext = vi.fn();
    render(<Harness onNext={onNext} />);
    await user.click(screen.getByRole('checkbox', { name: 'Standard assembly' }));

    const name = screen.getByLabelText('Build name');
    expect(name).toHaveValue('');
    expect(name).toHaveAttribute('placeholder', 'Enter a build name');
    expect(name).not.toHaveAttribute('aria-invalid');
    expect(screen.getByRole('button', { name: 'Remove Standard assembly build 1' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(onNext).not.toHaveBeenCalled();
    expect(name).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText('Enter a build name')).toBeInTheDocument();
  });
});
