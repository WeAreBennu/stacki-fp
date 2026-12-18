// Displays uploaded files grouped by field on the review screen.
import { Paperclip, Pencil } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { eyebrow } from '@/components/ui/traveler';
import { formatFileSize } from '@/lib/flows/reviewFormat';
import type { ReviewAttachmentGroup } from '@/lib/flows/reviewView';
import type { SectionPath } from '@/lib/flows/types';

interface ReviewAttachmentsProps {
  groups: readonly ReviewAttachmentGroup[];
  onEdit: (pageKey: SectionPath, fieldId?: string) => void;
}

export function ReviewAttachments({ groups, onEdit }: ReviewAttachmentsProps) {
  return (
    <Card className="rounded-lg border-border shadow-none">
      <CardContent className="flex flex-col gap-4 pt-6">
        <section aria-labelledby="review-attachments-title" className="flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <Paperclip aria-hidden="true" className="size-4 text-muted-foreground" />
            <h3 id="review-attachments-title" className="text-title-4">Attached files</h3>
          </div>
          {groups.length === 0 ? (
            <p className="text-sm text-muted-foreground">No files attached.</p>
          ) : (
            <ul className="m-0 flex list-none flex-col divide-y divide-border border-y-2 border-border-strong p-0">
              {groups.map((group) => (
                <li key={group.key} className="flex flex-col gap-2 py-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className={eyebrow}>{group.sectionTitle}</p>
                      <p className="mt-0.5 text-sm font-semibold">{group.fieldLabel}</p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="min-h-11 shrink-0 cursor-pointer"
                      aria-label={`Edit ${group.fieldLabel} in ${group.sectionTitle}`}
                      onClick={() => onEdit(group.pageKey, group.fieldId)}
                    >
                      <Pencil aria-hidden="true" />
                      Edit
                    </Button>
                  </div>
                  <ul className="m-0 flex list-none flex-col gap-1 p-0">
                    {group.files.map((file, index) => (
                      <li
                        key={`${file.path}-${index}`}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-background px-3 py-2 text-xs"
                      >
                        <span className="min-w-0 break-all font-mono">{file.name}</span>
                        <span className="shrink-0 font-mono text-muted-foreground">
                          {formatFileSize(file.size)}
                        </span>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ul>
          )}
        </section>
      </CardContent>
    </Card>
  );
}
