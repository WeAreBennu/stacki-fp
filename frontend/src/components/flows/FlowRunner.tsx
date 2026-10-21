// Build sheet runner: loads the flow, then shows the loading state, the load error, or the runner.
import { Alert, AlertDescription } from '@/components/ui/alert';
import { FlowRunnerReady } from '@/components/flows/FlowRunnerReady';
import { useFlowLoad } from '@/components/flows/useFlowLoad';

export function FlowRunner() {
  const result = useFlowLoad();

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
  return <FlowRunnerReady load={result.data} />;
}
