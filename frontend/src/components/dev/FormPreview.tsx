// Form Preview Component
// Preview the form as users will see it

import { Info } from 'lucide-react';
import { FormRenderer } from '@/components/forms/FormRenderer';
import { Alert, AlertDescription } from '@/components/ui/alert';
import type { FormSchema } from '@/lib/forms/types';

interface FormPreviewProps {
  schema: FormSchema;
}

export function FormPreview({ schema }: FormPreviewProps) {
  const handleSave = async (data: Record<string, Record<string, any>>, currentStep: number) => {
    console.log('Preview: Save draft', { data, currentStep });
  };

  const handleSubmit = async (data: Record<string, Record<string, any>>) => {
    console.log('Preview: Submit form', data);
    alert('Preview submitted. The data is in the browser console.');
  };

  return (
    <div className="space-y-4">
      <Alert role="note">
        <Info className="size-4" aria-hidden="true" />
        <AlertDescription>
          <strong className="font-semibold">Preview mode:</strong> this is how users see the form.
          Submissions here go to the browser console, not the database.
        </AlertDescription>
      </Alert>

      <FormRenderer
        schema={schema}
        onSave={handleSave}
        onSubmit={handleSubmit}
        autoSaveInterval={0} // Disable auto-save in preview
      />
    </div>
  );
}
