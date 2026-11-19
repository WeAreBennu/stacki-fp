// State of the internal (QP only) fields editor (#121): the values being
// edited, the version they are based on, the reason, and the save outcome.
import { useEffect, useState } from 'react';
import type { InternalData } from '@/lib/flows/internalData';
import type { InternalRecord } from '@/lib/submissions/internalDetail';
import { requestInternalSave } from './requestInternalSave';

export interface InternalFieldsState {
  data: InternalData;
  version: number;
  reason: string;
  saving: boolean;
  error: string | null;
  status: string;
  conflict: InternalRecord | null;
}

const fresh = (record: InternalRecord): InternalFieldsState => ({
  data: record.data, version: record.version, reason: '', saving: false, error: null, status: '', conflict: null,
});

const withValue = (data: InternalData, path: string, stepId: string, fieldId: string, value: unknown): InternalData => ({
  ...data,
  [path]: { ...data[path], [stepId]: { ...data[path]?.[stepId], [fieldId]: value } },
});

export function useInternalFields(submissionId: string, record: InternalRecord) {
  const [state, setState] = useState(() => fresh(record));
  useEffect(() => setState(fresh(record)), [record]);

  const patch = (change: Partial<InternalFieldsState>) => setState((s) => ({ ...s, ...change }));

  const setValue = (path: string, stepId: string, fieldId: string, value: unknown) =>
    setState((s) => ({ ...s, data: withValue(s.data, path, stepId, fieldId, value), status: '' }));

  const save = async () => {
    if (!state.reason.trim()) return patch({ error: 'Give a reason for this change.' });
    patch({ saving: true, error: null, status: '' });
    const result = await requestInternalSave(submissionId, {
      data: state.data, expected_version: state.version, edit_reason: state.reason,
    });
    if (result.kind === 'saved') {
      return patch({ ...fresh(result.internal), status: 'Internal fields saved.' });
    }
    if (result.kind === 'conflict') {
      return patch({ saving: false, conflict: result.current, error: 'Someone else changed the internal fields since you opened them.' });
    }
    patch({ saving: false, error: result.message });
  };

  const loadCurrent = () => state.conflict && setState(fresh(state.conflict));

  return { state, setReason: (reason: string) => patch({ reason }), setValue, save, loadCurrent };
}
