import { eyebrow } from '@/components/ui/traveler';
import { formatDuration } from '@/lib/analytics/formatDuration';
import type { AnalyticsSummary } from '@/lib/analytics/types';

interface AnalyticsSummaryCardsProps {
  summary: AnalyticsSummary;
}

export function AnalyticsSummaryCards({ summary }: AnalyticsSummaryCardsProps) {
  const completionValue = summary.completionRate === null ? 'No data' : `${summary.completionRate}%`;
  const completionNote =
    summary.startedCount === 0
      ? 'No forms started in this period'
      : `${summary.submittedCount} of ${summary.startedCount} started`;
  const durationNote =
    summary.timedSubmissionCount === 0
      ? 'Recorded when drafts are submitted'
      : `Based on ${summary.timedSubmissionCount} timed ${summary.timedSubmissionCount === 1 ? 'submission' : 'submissions'}`;

  const items = [
    { label: 'Submitted', value: String(summary.submittedCount), note: 'Completed build sheets' },
    { label: 'In-progress drafts', value: String(summary.draftCount), note: 'Saved but not submitted' },
    { label: 'Completion rate', value: completionValue, note: completionNote },
    { label: 'Avg. time to complete', value: formatDuration(summary.averageCompletionSeconds), note: durationNote },
  ];

  return (
    <section aria-labelledby="summary-heading" className="space-y-3">
      <h2 id="summary-heading" className={eyebrow}>Overview</h2>
      <ul className="grid grid-cols-1 gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
        {items.map((item) => (
          <li key={item.label} className="flex flex-col gap-1 bg-card p-4">
            <span className="text-xs font-semibold uppercase tracking-[0.06em] text-muted-foreground">
              {item.label}
            </span>
            <span className="font-mono text-2xl font-medium tabular-nums text-foreground sm:text-3xl">
              {item.value}
            </span>
            <span className="text-xs text-muted-foreground">{item.note}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
