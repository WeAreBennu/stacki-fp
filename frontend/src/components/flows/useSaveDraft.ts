// Save Draft for the runner: saves at once (not waiting for the autosave),
// then leaves. On a failure it stays and moves focus to the error alert.
import { useEffect, useRef, useState } from 'react';
import type { SaveDraft } from './SaveDraftButton';

export function useSaveDraft(save: () => Promise<boolean>, onSaved: () => void) {
  const [saving, setSaving] = useState(false);
  const [failures, setFailures] = useState(0);
  const errorRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (failures > 0) errorRef.current?.focus();
  }, [failures]);

  const run = async () => {
    setSaving(true);
    if (await save()) {
      // Stays busy while the page leaves, so the draft is not saved twice.
      onSaved();
      return;
    }
    setSaving(false);
    setFailures((n) => n + 1);
  };

  const saveDraft: SaveDraft = { save: run, saving };
  return { saveDraft, errorRef };
}
