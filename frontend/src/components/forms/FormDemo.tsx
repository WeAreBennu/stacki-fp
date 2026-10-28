// Form Demo Component
// Demonstrates the form renderer with example schema

import { useState } from 'react';
import { MultiStepForm } from './MultiStepForm';
import { exampleBuildSheetSchema } from '@/lib/forms/exampleSchema';
import { CircleCheck } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';

export function FormDemo() {
  const [submitted, setSubmitted] = useState(false);
  const [submittedData, setSubmittedData] = useState<any>(null);

  const handleSubmit = async (data: Record<string, Record<string, any>>) => {
    setSubmittedData(data);
    setSubmitted(true);

    // In production, this would call the API
    // await fetch(`/api/forms/${schema.id}/submit`, {
    //   method: 'POST',
    //   body: JSON.stringify({ data }),
    // });
  };

  if (submitted) {
    return (
      <div className="mx-auto flex max-w-4xl flex-col gap-6">
        <Alert className="rounded-md border-success bg-card [&>svg]:text-success">
          <CircleCheck className="size-4" aria-hidden="true" />
          <AlertDescription>Form submitted.</AlertDescription>
        </Alert>

        <div className="rounded-lg border border-border bg-card p-6">
          <h2 className="mb-4 text-title-4">Submitted data</h2>
          <pre className="overflow-x-auto rounded-md bg-muted p-4 font-mono text-xs">
            {JSON.stringify(submittedData, null, 2)}
          </pre>
        </div>

        <div className="text-center">
          <Button
            onClick={() => {
              setSubmitted(false);
              setSubmittedData(null);
            }}
          >
            Start a new form
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6 rounded-lg border border-border bg-card p-4">
        <h3 className="mb-2 text-sm font-semibold">Demo features</h3>
        <ul className="flex list-disc flex-col gap-1 pl-5 text-sm text-muted-foreground">
          <li>Multi-step form with progress bar</li>
          <li>Conditional steps (only show selected services)</li>
          <li>Conditional fields (custom package details, wire type)</li>
          <li>Auto-calculated fields (total width = die width + street width)</li>
          <li>Unit fields (value + unit dropdown)</li>
          <li>Validation with error messages</li>
          <li>Auto-save every 30 seconds (draft persisted to your account)</li>
        </ul>
      </div>

      <MultiStepForm
        schema={exampleBuildSheetSchema}
        onSubmit={handleSubmit}
        autoSaveInterval={30000}
      />
    </div>
  );
}
