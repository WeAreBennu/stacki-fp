import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/lib/flows/flowService', () => ({ loadPinnedModules: vi.fn() }));
vi.mock('@/lib/flows/flowSectionsView', () => ({ flowSectionsView: vi.fn() }));

import { loadSubmissionSections } from '@/lib/pdf/loadSubmissionSections';
import { loadPinnedModules } from '@/lib/flows/flowService';
import { flowSectionsView } from '@/lib/flows/flowSectionsView';

describe('loadSubmissionSections', () => {
  beforeEach(() => vi.clearAllMocks());

  it('reads a plain (non-flow) submission directly off its form_data', async () => {
    const sections = await loadSubmissionSections({
      module_revisions: null,
      form_data: { contact_info: { company_name: 'Acme' } },
    });

    expect(sections).toEqual([{ title: 'Contact info', fields: [{ label: 'Company name', value: 'Acme' }] }]);
    expect(loadPinnedModules).not.toHaveBeenCalled();
  });

  it('resolves flow sections against the pinned module revisions', async () => {
    vi.mocked(loadPinnedModules).mockResolvedValue({ wireBond: { slug: 'wireBond', name: 'Wire bond', revision: 1, steps: [] } });
    vi.mocked(flowSectionsView).mockReturnValue([
      {
        path: 'build:b1:wireBond',
        title: 'Wire bond',
        group: 'Standard assembly 1',
        fields: [{ key: 'build:b1:wireBond.step.field', label: 'Wire diameter', value: '1 mil' }],
      },
    ]);

    const submission = { module_revisions: { wireBond: 1 }, form_data: { builds: [] } };
    const sections = await loadSubmissionSections(submission as any);

    expect(loadPinnedModules).toHaveBeenCalledWith({ wireBond: 1 });
    expect(sections).toEqual([
      { title: 'Wire bond', group: 'Standard assembly 1', fields: [{ label: 'Wire diameter', value: '1 mil' }] },
    ]);
  });

  it('omits the group key for a fixed (non-build) section', async () => {
    vi.mocked(loadPinnedModules).mockResolvedValue({});
    vi.mocked(flowSectionsView).mockReturnValue([{ path: 'start', title: 'Start', fields: [] }]);

    const sections = await loadSubmissionSections({ module_revisions: { start: 1 }, form_data: {} } as any);

    expect(sections).toEqual([{ title: 'Start', fields: [] }]);
  });
});
