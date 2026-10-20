import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { FormPreview } from '@/components/dev/FormPreview';

type RendererProps = {
  schema: unknown;
  onSave: (data: Record<string, Record<string, unknown>>, step: number) => Promise<void>;
  onSubmit: (data: Record<string, Record<string, unknown>>) => Promise<void>;
  autoSaveInterval: number;
};

let captured: RendererProps | null = null;

vi.mock('@/components/forms/FormRenderer', () => ({
  FormRenderer: (props: RendererProps) => {
    captured = props;
    return <div data-testid="renderer">renderer</div>;
  },
}));

const schema = { id: 'f1', name: 'Demo', steps: [] } as never;

describe('FormPreview (coverage)', () => {
  beforeEach(() => {
    captured = null;
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('explains preview mode and renders the form renderer with auto-save disabled', () => {
    render(<FormPreview schema={schema} />);
    expect(screen.getByText('Preview Mode:')).toBeInTheDocument();
    expect(screen.getByTestId('renderer')).toBeInTheDocument();
    expect(captured?.schema).toBe(schema);
    expect(captured?.autoSaveInterval).toBe(0);
  });

  it('logs draft saves to the console with the step number', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    render(<FormPreview schema={schema} />);
    const data = { step1: { name: 'Ada' } };
    await captured!.onSave(data, 2);
    expect(log).toHaveBeenCalledWith('Preview: Save draft', { data, currentStep: 2 });
  });

  it('logs submissions and tells the user the data is in the console', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    const alertSpy = vi.fn();
    vi.stubGlobal('alert', alertSpy);
    render(<FormPreview schema={schema} />);
    const data = { step1: { name: 'Lin' } };
    await captured!.onSubmit(data);
    expect(log).toHaveBeenCalledWith('Preview: Submit form', data);
    expect(alertSpy).toHaveBeenCalledWith(
      'Form submitted! (Preview mode - check console for data)'
    );
  });
});
