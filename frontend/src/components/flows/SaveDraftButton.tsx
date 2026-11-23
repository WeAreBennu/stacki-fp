// Bottom-left button of the runner's pages: saves the draft now and leaves.
// Going back is the outline's job.
import { Button } from '@/components/ui/button';

export interface SaveDraft {
  save(): void | Promise<void>;
  saving: boolean;
}

export function SaveDraftButton({ saveDraft }: { saveDraft: SaveDraft }) {
  return (
    <Button type="button" variant="outline" onClick={saveDraft.save} disabled={saveDraft.saving}>
      {saveDraft.saving ? 'Saving...' : 'Save Draft'}
    </Button>
  );
}
