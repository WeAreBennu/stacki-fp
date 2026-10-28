// Admin view of a build sheet submission grouped by section. Read-only.
import { eyebrow } from '@/components/ui/traveler';
import { GroupRowsTable } from './GroupRowsTable';
import { Value, isGroupRows } from './submissionValue';
import type { FlowSectionView } from '@/lib/flows/flowSectionsView';

export function FlowSubmissionData({ sections }: { sections: FlowSectionView[] }) {
  return (
    <div className="space-y-6">
      {sections.map((section, index) => (
        <div key={section.path}>
          {section.group && section.group !== sections[index - 1]?.group && (
            <h3 className="mb-2 text-base font-semibold">{section.group}</h3>
          )}
          <h4 className="mb-2 text-sm font-semibold">{section.title}</h4>
          <dl className="divide-y divide-border border-y-2 border-border-strong">
            {section.fields.map((field) => (
              <div key={field.key} className="py-2.5">
                <dt className={eyebrow}>{field.label}</dt>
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
