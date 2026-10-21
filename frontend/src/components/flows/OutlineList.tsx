// The section list shared by the inline outline and the small-screen drawer.
// Consecutive sections with the same group sit under one group heading.
import type { PositionSection, SectionPath, SectionStatus } from '@/lib/flows/types';

export interface OutlineItem {
  path: SectionPath;
  title: string;
  group?: string;
  status: SectionStatus;
}

export const STATUS_TEXT: Record<SectionStatus, string> = {
  not_started: 'Not started',
  in_progress: 'In progress',
  complete: 'Complete',
  needs_attention: 'Needs attention',
};

interface OutlineListProps {
  items: OutlineItem[];
  current: PositionSection;
  canJump: boolean;
  onJump(path: SectionPath): void;
}

interface GroupRun {
  group?: string;
  items: OutlineItem[];
}

function groupRuns(items: OutlineItem[]): GroupRun[] {
  const runs: GroupRun[] = [];
  for (const item of items) {
    const last = runs[runs.length - 1];
    if (last && last.group === item.group) last.items.push(item);
    else runs.push({ group: item.group, items: [item] });
  }
  return runs;
}

const ALWAYS_OPEN: SectionPath[] = ['start', 'services'];

export function OutlineList({ items, current, canJump, onJump }: OutlineListProps) {
  const complete = items.filter((item) => item.status === 'complete').length;
  return (
    <>
      <p className="text-sm text-muted-foreground">{`${complete} of ${items.length} sections complete`}</p>
      {groupRuns(items).map((run, index) => (
        <div key={index}>
          {run.group && <h3 className="mt-3 text-sm font-semibold">{run.group}</h3>}
          <ol className="mt-1 flex flex-col gap-1">
            {run.items.map((item) => {
              const enabled = canJump || ALWAYS_OPEN.includes(item.path);
              return (
                <li key={item.path}>
                  <button
                    type="button"
                    aria-label={`${item.title}, ${STATUS_TEXT[item.status]}`}
                    aria-current={item.path === current ? 'step' : undefined}
                    disabled={!enabled}
                    onClick={() => onJump(item.path)}
                    className="flex w-full min-h-11 flex-col items-start rounded-md px-3 py-2 text-left hover:bg-accent disabled:opacity-50"
                  >
                    <span>{item.title}</span>
                    <span className="text-xs text-muted-foreground">{STATUS_TEXT[item.status]}</span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      ))}
    </>
  );
}
