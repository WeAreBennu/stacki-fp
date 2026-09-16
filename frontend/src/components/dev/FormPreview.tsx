// Form Preview Component
// Preview the form as users will see it

import { FormRenderer } from '@/components/forms/FormRenderer';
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
    alert('Form submitted! (Preview mode - check console for data)');
  };

  return (
    <div className="space-y-4">
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <p className="text-sm text-blue-900">
          <strong>Preview Mode:</strong> This is how users will see your form. 
          Form submissions in preview mode are logged to the console.
        </p>
      </div>

      <FormRenderer
        schema={schema}
        onSave={handleSave}
        onSubmit={handleSubmit}
        autoSaveInterval={0} // Disable auto-save in preview
      />
    </div>
  );
}
