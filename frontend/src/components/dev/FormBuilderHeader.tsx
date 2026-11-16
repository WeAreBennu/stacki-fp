// Form Builder Header
// Page header for the builder: eyebrow, title, Delete form, Cancel and Save form.

import { Button } from '@/components/ui/button';
import { eyebrow, pageHeader, pageTitle } from '@/components/ui/traveler';
import { DeleteFormControl } from './DeleteFormControl';

interface FormBuilderHeaderProps {
  // The saved form being edited; Delete form acts on it.
  form: { id: string; name: string };
  saving: boolean;
  onSave: () => void;
  onCancel: () => void;
}

export function FormBuilderHeader({ form, saving, onSave, onCancel }: FormBuilderHeaderProps) {
  return (
    <header className={pageHeader}>
      <div>
        <p className={eyebrow}>Developer · Forms · Edit</p>
        <h1 className={pageTitle}>Edit form</h1>
      </div>
      <div className="flex gap-2">
        <DeleteFormControl formId={form.id} formName={form.name} />
        <Button variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button onClick={onSave} disabled={saving}>
          {saving ? 'Saving...' : 'Save form'}
        </Button>
      </div>
    </header>
  );
}
