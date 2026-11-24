// Thin wrapper so the Astro island only needs one client:load root, matching
// the admin SubmissionListPage pattern. After Save Draft in the build sheet it
// also confirms the saved draft.
import { DraftSavedNotice } from '@/components/flows/DraftSavedNotice';
import { useDraftSavedFlag } from '@/components/flows/useDraftSavedFlag';
import { SubmissionHistoryList } from './SubmissionHistoryList';

export function SubmissionHistoryListPage() {
  const draftSaved = useDraftSavedFlag();
  return <SubmissionHistoryList notice={draftSaved ? <DraftSavedNotice resumeHref="/forms" /> : undefined} />;
}
