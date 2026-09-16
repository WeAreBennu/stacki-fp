// Form Demo Component
// Demonstrates the form renderer with example schema

import { useState } from 'react';
import { FormRenderer } from './FormRenderer';
import { exampleBuildSheetSchema } from '@/lib/forms/exampleSchema';
import { Alert, AlertDescription } from '@/components/ui/alert';

export function FormDemo() {
  const [submitted, setSubmitted] = useState(false);
  const [submittedData, setSubmittedData] = useState<any>(null);

  const handleSave = async (data: Record<string, Record<string, any>>, currentStep: number) => {
    console.log('Saving draft:', { data, currentStep });
    // In production, this would call the API
    // await fetch(`/api/forms/${schema.id}/draft`, {
    //   method: 'POST',
    //   body: JSON.stringify({ data, current_step: currentStep }),
    // });
  };

  const handleSubmit = async (data: Record<string, Record<string, any>>) => {
    console.log('Submitting form:', data);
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
      <div className="max-w-4xl mx-auto space-y-6">
        <Alert className="bg-green-50 border-green-200">
          <AlertDescription className="text-green-900">
            Form submitted successfully!
          </AlertDescription>
        </Alert>

        <div className="bg-white rounded-lg border p-6">
          <h2 className="text-2xl font-bold mb-4">Submitted Data</h2>
          <pre className="bg-gray-50 p-4 rounded overflow-x-auto text-sm">
            {JSON.stringify(submittedData, null, 2)}
          </pre>
        </div>

        <div className="text-center">
          <button
            onClick={() => {
              setSubmitted(false);
              setSubmittedData(null);
            }}
            className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            Start New Form
          </button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
        <h3 className="font-semibold text-blue-900 mb-2">Demo Features:</h3>
        <ul className="text-sm text-blue-800 space-y-1">
          <li>• Multi-step form with progress bar</li>
          <li>• Conditional steps (only show selected services)</li>
          <li>• Conditional fields (custom package details, wire type)</li>
          <li>• Auto-calculated fields (total width = die width + street width)</li>
          <li>• Unit fields (value + unit dropdown)</li>
          <li>• Validation with error messages</li>
          <li>• Auto-save every 30 seconds (console logs)</li>
        </ul>
      </div>

      <FormRenderer
        schema={exampleBuildSheetSchema}
        onSave={handleSave}
        onSubmit={handleSubmit}
        autoSaveInterval={30000}
      />
    </div>
  );
}
