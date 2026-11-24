import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { authFetch } from '@/lib/db/authFetch';
import { FlowRunner } from '@/components/flows/FlowRunner';
import { emptyAnswers } from '@/lib/flows/answers';
import { ITAR_UPLOADS_DISABLED_MESSAGE } from '@/lib/flows/itar';
import type { FlowAnswers, FlowPosition, ModuleSchemas } from '@/lib/flows/types';
import { answersWith, testModules } from '../../lib/flows/fixtures';

vi.mock('@/lib/db/authFetch', () => ({ authFetch: vi.fn() }));

const mocked = vi.mocked(authFetch);

function reply(status: number, body: unknown = {}): Response {
  return { ok: status < 400, status, json: async () => body } as unknown as Response;
}

function itarModules(): ModuleSchemas {
  const modules = testModules();
  modules['shared-start'] = {
    ...modules['shared-start'],
    steps: [
      {
        id: 'order',
        title: 'Order',
        fields: [
          {
            id: 'itar',
            type: 'radio',
            label: 'ITAR controlled?',
            options: [
              { value: 'yes', label: 'Yes' },
              { value: 'no', label: 'No' },
            ],
            validation: { required: true },
          },
        ],
      },
    ],
  };
  modules['wafer-prep'] = {
    ...modules['wafer-prep'],
    steps: [
      {
        id: 'dicing',
        title: 'Dicing',
        fields: [
          {
            id: 'mpw_files',
            type: 'file',
            label: 'Reticle layout',
            validation: { required: true },
          },
        ],
      },
    ],
  };
  return modules;
}

function renderRunner(answers: FlowAnswers, position: FlowPosition | null = null) {
  const modules = itarModules();
  mocked.mockImplementation(async (url: string) => {
    if (url === '/api/flows/build-sheet') {
      return reply(200, {
        formId: 'f1',
        name: 'QP Build Sheet',
        modules,
        pins: { 'shared-start': 1 },
        answers,
        position,
      });
    }
    if (url.endsWith('/draft')) return reply(200);
    if (url.endsWith('/submit')) return reply(200);
    throw new Error(`unexpected ${url}`);
  });
  return render(<FlowRunner onDraftSaved={vi.fn()} />);
}

beforeEach(() => {
  mocked.mockReset();
});

describe('FlowRunner ITAR acknowledgement and upload disabling', () => {
  it('hides the ITAR warning banner before ITAR is answered', async () => {
    renderRunner(emptyAnswers(), { section: 'start', step: 0 });
    await screen.findByRole('heading', { name: 'Shared Start' });
    expect(screen.queryByRole('complementary', { name: 'ITAR-controlled data' })).not.toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('opens the ITAR pop-up on Yes, acknowledges it, shows the banner, and disables file uploads in Wafer Prep', async () => {
    const user = userEvent.setup();
    renderRunner(
      answersWith({ services: { waferPrep: true } }),
      { section: 'start', step: 0 },
    );

    await screen.findByRole('heading', { name: 'Shared Start' });
    await user.click(screen.getByRole('radio', { name: 'Yes' }));

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.queryByRole('complementary', { name: 'ITAR-controlled data' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Acknowledge' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Yes' })).toBeChecked();
    expect(screen.getByRole('complementary', { name: 'ITAR-controlled data' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^Wafer Prep,/ }));
    const fileInput = await screen.findByLabelText('Reticle layout');
    expect(fileInput).toBeDisabled();
    expect(screen.getByText(ITAR_UPLOADS_DISABLED_MESSAGE)).toBeInTheDocument();
  });

  it('sets ITAR to No and keeps file uploads enabled when Cancel is clicked', async () => {
    const user = userEvent.setup();
    renderRunner(
      answersWith({ services: { waferPrep: true } }),
      { section: 'start', step: 0 },
    );

    await screen.findByRole('heading', { name: 'Shared Start' });
    await user.click(screen.getByRole('radio', { name: 'Yes' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'No' })).toBeChecked();
    expect(screen.queryByRole('complementary', { name: 'ITAR-controlled data' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^Wafer Prep,/ }));
    expect(await screen.findByLabelText('Reticle layout')).toBeEnabled();
  });

  it('clears the ITAR answer when closed with the X button or Escape', async () => {
    const user = userEvent.setup();
    renderRunner(emptyAnswers(), { section: 'start', step: 0 });

    await screen.findByRole('heading', { name: 'Shared Start' });
    await user.click(screen.getByRole('radio', { name: 'Yes' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Close' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Yes' })).not.toBeChecked();
    expect(screen.getByRole('radio', { name: 'No' })).not.toBeChecked();

    // Selecting Yes again and pressing Escape also clears the answer
    await user.click(screen.getByRole('radio', { name: 'Yes' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Yes' })).not.toBeChecked();
    expect(screen.getByRole('radio', { name: 'No' })).not.toBeChecked();
  });

  it('re-enables file uploads on Yes -> No and re-triggers the pop-up on No -> Yes', async () => {
    const user = userEvent.setup();
    renderRunner(
      answersWith({ services: { waferPrep: true } }),
      { section: 'start', step: 0 },
    );

    await screen.findByRole('heading', { name: 'Shared Start' });
    await user.click(screen.getByRole('radio', { name: 'Yes' }));
    await user.click(screen.getByRole('button', { name: 'Acknowledge' }));
    expect(screen.getByRole('complementary', { name: 'ITAR-controlled data' })).toBeInTheDocument();

    // Switch to No
    await user.click(screen.getByRole('radio', { name: 'No' }));
    expect(screen.queryByRole('complementary', { name: 'ITAR-controlled data' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /^Wafer Prep,/ }));
    expect(await screen.findByLabelText('Reticle layout')).toBeEnabled();

    // Go back to Start and switch back to Yes -> pop-up must re-trigger
    await user.click(screen.getByRole('button', { name: /^Shared Start,/ }));
    await user.click(await screen.findByRole('radio', { name: 'Yes' }));
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('treats a resumed draft with itar=yes as already acknowledged without showing a surprise pop-up', async () => {
    renderRunner(
      answersWith({
        start: { order: { itar: 'yes' } },
        services: { waferPrep: true },
      }),
      { section: 'waferPrep', step: 0 },
    );

    const fileInput = await screen.findByLabelText('Reticle layout');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('complementary', { name: 'ITAR-controlled data' })).toBeInTheDocument();
    expect(fileInput).toBeDisabled();
    expect(screen.getByText(ITAR_UPLOADS_DISABLED_MESSAGE)).toBeInTheDocument();
  });
});
