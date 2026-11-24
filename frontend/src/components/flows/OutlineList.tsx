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

// The section-status diamond, drawn from the QP mark's square-on-point geometry, so
// state never rests on colour alone: hollow, half, solid red, ringed crimson.
const DIAMOND = 'mt-[3px] size-3.5 rotate-45 scale-[0.78] rounded-sm border-[1.5px]';
const DIAMOND_CLASSES: Record<SectionStatus, string> = {
  not_started: 'border-input',
  in_progress: 'border-primary bg-[linear-gradient(135deg,var(--primary)_50%,transparent_50%)]',
  complete: 'border-primary bg-primary',
  needs_attention:
    'border-destructive bg-card shadow-[inset_0_0_0_3px_var(--card),inset_0_0_0_7px_var(--destructive)]',
};

const ITEM =
  'grid w-full min-h-11 grid-cols-[16px_1fr_auto] items-start gap-x-2 rounded-md px-3 py-2 text-left text-sm text-foreground transition-colors duration-150 hover:bg-accent aria-[current=step]:bg-card aria-[current=step]:font-semibold aria-[current=step]:shadow-[inset_0_0_0_1px_var(--primary)] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-transparent';

const ERROR_BADGE =
  'mt-0.5 inline-flex size-5 items-center justify-center rounded-full bg-destructive text-xs leading-none font-bold text-destructive-foreground';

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
    <div className="flex flex-col gap-1">
      <p className="mb-2 text-xs leading-4 text-muted-foreground">{`${complete} of ${items.length} sections complete`}</p>
      {groupRuns(items).map((run, index) => (
        <div key={index}>
          {run.group && <h3 className="mt-3 mb-1 text-xs leading-4 font-semibold tracking-[0.08em] text-muted-foreground uppercase">{run.group}</h3>}
          <ol className="m-0 flex list-none flex-col gap-0.5 p-0">
            {run.items.map((item) => {
              const enabled = canJump || ALWAYS_OPEN.includes(item.path);
              const hasErrors = item.status === 'needs_attention';
              const label = hasErrors
                ? `${item.title}, ${STATUS_TEXT[item.status]}, has errors`
                : `${item.title}, ${STATUS_TEXT[item.status]}`;
              return (
                <li key={item.path}>
                  <button
                    type="button"
                    aria-label={label}
                    aria-current={item.path === current ? 'step' : undefined}
                    disabled={!enabled}
                    onClick={() => onJump(item.path)}
                    className={ITEM}
                  >
                    <span aria-hidden="true" className={`${DIAMOND} ${DIAMOND_CLASSES[item.status]}`} />
                    <span>{item.title}</span>
                    {hasErrors && (
                      <span aria-hidden="true" className={ERROR_BADGE}>
                        !
                      </span>
                    )}
                    <span className="col-start-2 text-xs leading-4 font-normal text-muted-foreground">
                      {STATUS_TEXT[item.status]}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      ))}
    </div>
  );
}
