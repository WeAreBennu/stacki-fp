// Final review step before submitting a build sheet order.
import { useEffect, useRef, type ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { ReviewError } from '@/lib/flows/reviewErrors';
import type { ReviewModel } from '@/lib/flows/reviewView';
import type { SectionPath } from '@/lib/flows/types';
import { FLOW_NAV } from './flowStyles';
import { ReviewAttachments } from './ReviewAttachments';
import { ReviewErrors } from './ReviewErrors';
import { ReviewSectionCard } from './ReviewSectionCard';
import { SaveDraftButton, type SaveDraft } from './SaveDraftButton';

interface FlowReviewViewProps {
  model: ReviewModel;
  errors: readonly ReviewError[];
  beforeSubmit?: ReactNode;
  saveDraft: SaveDraft;
  submitting: boolean;
  onBack: () => void;
  onEdit: (pageKey: SectionPath, fieldId?: string) => void;
  onSubmit: () => void;
}

export function FlowReviewView({
  model,
  errors,
  beforeSubmit,
  saveDraft,
  submitting,
  onBack,
  onEdit,
  onSubmit,
}: FlowReviewViewProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <div>
        <h2
          ref={headingRef}
          tabIndex={-1}
          className="text-title-3 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          Review and submit
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Check your answers below before sending this build sheet to QP.
        </p>
      </div>

      <ReviewErrors errors={errors} onJump={onEdit} />
      <ReviewAttachments groups={model.attachments} onEdit={onEdit} />

      <div className="flex flex-col gap-4">
        {model.sections.map((section) => (
          <ReviewSectionCard key={section.path} section={section} onEdit={onEdit} />
        ))}
      </div>

      {beforeSubmit}

      {submitting && (
        <p role="status" className="text-sm text-muted-foreground">
          Submitting your build sheet...
        </p>
      )}

      <div className={`${FLOW_NAV} flex-wrap`}>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            className="min-h-11 cursor-pointer"
            onClick={onBack}
            disabled={submitting}
          >
            <ArrowLeft aria-hidden="true" />
            Back
          </Button>
          <SaveDraftButton saveDraft={saveDraft} />
        </div>
        <Button
          type="button"
          className="min-h-11 cursor-pointer"
          onClick={onSubmit}
          disabled={submitting}
        >
          {submitting ? 'Submitting...' : 'Submit'}
        </Button>
      </div>
    </div>
  );
}
