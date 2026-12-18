// Lists blocking validation errors on the review screen with jump buttons.
import { CircleAlert } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import type { ReviewError } from '@/lib/flows/reviewErrors';
import type { SectionPath } from '@/lib/flows/types';
import { DESTRUCTIVE_ALERT } from './flowStyles';

interface ReviewErrorsProps {
  errors: readonly ReviewError[];
  onJump: (pageKey: SectionPath, fieldId?: string) => void;
}

export function ReviewErrors({ errors, onJump }: ReviewErrorsProps) {
  if (errors.length === 0) return null;
  const heading = errors.length === 1
    ? '1 item must be resolved before you submit'
    : `${errors.length} items must be resolved before you submit`;

  return (
    <Alert variant="destructive" className={DESTRUCTIVE_ALERT}>
      <CircleAlert aria-hidden="true" />
      <AlertDescription className="flex flex-col gap-3">
        <p className="font-semibold text-destructive">{heading}</p>
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {errors.map((err) => (
            <li
              key={err.key}
              className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-destructive/30 bg-card px-3 py-2 text-foreground"
            >
              <div className="min-w-0 flex-1 text-sm break-words">
                <span className="font-semibold">{`${err.sectionTitle}: `}</span>
                <span>{err.message}</span>
              </div>
              {err.pageKey && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="min-h-11 shrink-0 cursor-pointer"
                  aria-label={`Fix ${err.sectionTitle}: ${err.message}`}
                  onClick={() => onJump(err.pageKey!, err.fieldId)}
                >
                  Go to section
                </Button>
              )}
            </li>
          ))}
        </ul>
      </AlertDescription>
    </Alert>
  );
}
