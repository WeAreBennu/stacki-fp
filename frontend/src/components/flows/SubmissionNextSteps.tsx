// Post-submission guidance shown once a build sheet is submitted (#262).
import { ArrowRight } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';

export function SubmissionNextSteps() {
  return (
    <Card className="mt-4 rounded-lg border-border shadow-none">
      <CardContent className="flex flex-col gap-3 pt-6 text-sm">
        <p className="font-semibold text-foreground">What happens next</p>
        <p className="text-muted-foreground">
          Your build sheet is saved in your submission history, where you can view details and download a PDF copy at
          any time.
        </p>
        <p className="text-muted-foreground">
          Submitted build sheets are locked while the QP team reviews them. To request a change, open your submission
          and select <span className="font-medium text-foreground">Request an edit</span>, or use{' '}
          <span className="font-medium text-foreground">Duplicate</span> to start a new build sheet.
        </p>
        <div className="pt-1">
          <a
            href="/submissions"
            className="inline-flex items-center gap-1.5 font-semibold text-primary underline underline-offset-4 hover:text-primary-hover"
          >
            View my submissions
            <ArrowRight aria-hidden="true" className="size-4" />
          </a>
        </div>
      </CardContent>
    </Card>
  );
}
