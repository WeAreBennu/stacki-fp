// Admin view of a build sheet submission grouped by section. Read-only.
import { GroupRowsTable } from './GroupRowsTable';
import { Value, isGroupRows } from './submissionValue';
import type { FlowSectionView } from '@/lib/flows/flowSectionsView';

export function FlowSubmissionData({ sections }: { sections: FlowSectionView[] }) {
  return (
    <div className="border border-border bg-muted p-4 space-y-6">
      {sections.map((section, index) => (
        <div key={section.path}>
          {section.group && section.group !== sections[index - 1]?.group && (
            <h3 className="text-base font-semibold mb-2">{section.group}</h3>
          )}
          <h4 className="text-sm font-semibold mb-2">{section.title}</h4>
          <dl className="space-y-3">
            {section.fields.map((field) => (
              <div key={field.key} className="border-b border-border pb-2 last:border-0">
                <dt className="font-mono text-xs uppercase tracking-wider text-muted-foreground">{field.label}</dt>
                <dd className="mt-1">
                  {isGroupRows(field.value) ? (
                    <GroupRowsTable label={field.label} rows={field.value} />
                  ) : (
                    <Value value={field.value} />
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      ))}
    </div>
  );
}
