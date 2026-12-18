// One active section card on the review screen, with an Edit action.
import { Pencil } from 'lucide-react';
import { GroupRowsTable } from '@/components/admin/GroupRowsTable';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { eyebrow } from '@/components/ui/traveler';
import { formatFileSize, type ReviewValue } from '@/lib/flows/reviewFormat';
import type { ReviewSection } from '@/lib/flows/reviewView';
import type { SectionPath } from '@/lib/flows/types';

interface ReviewSectionCardProps {
  section: ReviewSection;
  onEdit: (pageKey: SectionPath, fieldId?: string) => void;
}

function FieldValue({ label, value }: { label: string; value: ReviewValue }) {
  if (value.kind === 'empty') {
    return <p className="text-sm text-muted-foreground">Not provided</p>;
  }
  if (value.kind === 'files') {
    return (
      <ul className="m-0 flex list-none flex-col gap-1 p-0">
        {value.files.map((file, index) => (
          <li key={`${file.path}-${index}`} className="font-mono text-xs break-all">
            {`${file.name} (${formatFileSize(file.size)})`}
          </li>
        ))}
      </ul>
    );
  }
  if (value.kind === 'group') {
    return (
      <div className="overflow-x-auto">
        <GroupRowsTable label={label} rows={value.rows} />
      </div>
    );
  }
  return <p className="text-sm whitespace-pre-wrap break-words">{value.text}</p>;
}

export function ReviewSectionCard({ section, onEdit }: ReviewSectionCardProps) {
  const headingId = `review-section-${section.path.replace(/[^a-zA-Z0-9_-]/g, '-')}`;

  return (
    <Card className="rounded-lg border-border shadow-none">
      <CardContent className="flex flex-col gap-4 pt-6">
        <section aria-labelledby={headingId} className="flex flex-col gap-3">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              {section.group && <p className={eyebrow}>{section.group}</p>}
              <h3 id={headingId} className="text-title-4 break-words">{section.title}</h3>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="min-h-11 shrink-0 cursor-pointer"
              aria-label={`Edit ${section.fullTitle}`}
              onClick={() => onEdit(section.pageKey, section.firstFieldId)}
            >
              <Pencil aria-hidden="true" />
              Edit
            </Button>
          </div>
          {section.fields.length === 0 ? (
            <p className="text-sm text-muted-foreground">No active questions in this section.</p>
          ) : (
            <dl className="m-0 divide-y divide-border border-y-2 border-border-strong">
              {section.fields.map((field) => (
                <div key={field.key} className="py-2.5">
                  <dt className={eyebrow}>{field.label}</dt>
                  <dd className="mt-1 ml-0 min-w-0">
                    <FieldValue label={field.label} value={field.value} />
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </section>
      </CardContent>
    </Card>
  );
}
