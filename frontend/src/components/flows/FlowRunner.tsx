// Build sheet runner: loads the flow, then shows the loading state, the load error, the runner,
// or the submitted message. Once submitted the runner unmounts, which also stops its autosave.
import { useState } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { FlowRunnerReady } from '@/components/flows/FlowRunnerReady';
import { useFlowLoad } from '@/components/flows/useFlowLoad';

export function FlowRunner() {
  const result = useFlowLoad();
  const [submitted, setSubmitted] = useState(false);

  if (result.state === 'loading') {
    return <div className="p-8 text-center text-muted-foreground">Loading build sheet...</div>;
  }
  if (result.state === 'error') {
    return (
      <div className="max-w-2xl mx-auto p-8">
        <Alert className="bg-red-50 border-red-200">
          <AlertDescription className="text-red-900">{result.message}</AlertDescription>
        </Alert>
      </div>
    );
  }
  if (submitted) {
    return (
      <div className="max-w-2xl mx-auto p-8">
        <Alert className="bg-green-50 border-green-200">
          <AlertDescription className="text-green-900">Build sheet submitted.</AlertDescription>
        </Alert>
      </div>
    );
  }
  return <FlowRunnerReady load={result.data} onSubmitted={() => setSubmitted(true)} />;
}
