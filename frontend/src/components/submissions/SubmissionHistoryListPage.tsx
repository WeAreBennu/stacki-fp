// Thin wrapper so the Astro island only needs one client:load root, matching
// the admin SubmissionListPage pattern.
import { SubmissionHistoryList } from './SubmissionHistoryList';

export function SubmissionHistoryListPage() {
  return <SubmissionHistoryList />;
}
