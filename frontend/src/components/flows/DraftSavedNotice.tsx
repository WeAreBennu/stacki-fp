// Confirms a Save Draft on the page it led to. It takes focus when shown, so
// screen readers read it out, and its status role announces it politely.
import { useEffect, useRef } from 'react';
import { CircleCheck } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface DraftSavedNoticeProps {
  // Where the customer picks the build sheet up again; omitted when it is on the page.
  resumeHref?: string;
}

export function DraftSavedNotice({ resumeHref }: DraftSavedNoticeProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    ref.current?.focus();
  }, []);

  return (
    <Alert
      ref={ref}
      variant="success"
      tabIndex={-1}
      className="outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <CircleCheck aria-hidden="true" />
      <AlertDescription>
        <strong className="font-semibold">Draft saved.</strong> Your answers are kept, so you can pick up where you
        left off at any time.
        {resumeHref && (
          <>
            {' '}
            <a href={resumeHref} className="font-semibold underline underline-offset-4">
              Continue your build sheet
            </a>
          </>
        )}
      </AlertDescription>
    </Alert>
  );
}
