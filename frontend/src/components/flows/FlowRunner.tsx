// Build sheet runner: loads the flow, then shows the loading state, the load error, the runner,
// or the submitted message. Once submitted the runner unmounts, which also stops its autosave.
import { useState } from 'react';
import { CircleAlert, CircleCheck } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { FlowRunnerReady } from '@/components/flows/FlowRunnerReady';
import { SubmissionNextSteps } from '@/components/flows/SubmissionNextSteps';
import { useFlowLoad } from '@/components/flows/useFlowLoad';
import { DESTRUCTIVE_ALERT } from './flowStyles';

interface FlowRunnerProps {
  // Where Save Draft goes once the draft is stored; the page decides.
  onDraftSaved(): void;
}

export function FlowRunner({ onDraftSaved }: FlowRunnerProps) {
  const result = useFlowLoad();
  const [submitted, setSubmitted] = useState(false);

  if (result.state === 'loading') {
    return <div className="p-8 text-center text-sm text-muted-foreground">Loading build sheet...</div>;
  }
  if (result.state === 'error') {
    return (
      <div className="mx-auto max-w-2xl px-4 py-8 sm:px-8">
        <Alert variant="destructive" className={DESTRUCTIVE_ALERT}>
          <CircleAlert aria-hidden="true" />
          <AlertDescription>{result.message}</AlertDescription>
        </Alert>
      </div>
    );
  }
  if (submitted) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-8 sm:px-8">
        <Alert variant="success" role="alert">
          <CircleCheck aria-hidden="true" />
          <AlertDescription>Build sheet submitted.</AlertDescription>
        </Alert>
        <SubmissionNextSteps />
      </div>
    );
  }
  return <FlowRunnerReady load={result.data} onSubmitted={() => setSubmitted(true)} onDraftSaved={onDraftSaved} />;
}
