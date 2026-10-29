// Form Builder Header
// Page header for the builder: eyebrow, title, Cancel and Save form.

import { Button } from '@/components/ui/button';
import { eyebrow, pageHeader, pageTitle } from '@/components/ui/traveler';
import { DeleteFormControl } from './DeleteFormControl';

interface FormBuilderHeaderProps {
  isEdit: boolean;
  saving: boolean;
  onSave: () => void;
  onCancel: () => void;
  // The saved form Delete form acts on; left out for a new form.
  deleteForm?: { id: string; name: string };
}

export function FormBuilderHeader({
  isEdit,
  saving,
  onSave,
  onCancel,
  deleteForm,
}: FormBuilderHeaderProps) {
  return (
    <header className={pageHeader}>
      <div>
        <p className={eyebrow}>Developer · Forms · {isEdit ? 'Edit' : 'New'}</p>
        <h1 className={pageTitle}>{isEdit ? 'Edit form' : 'New form'}</h1>
      </div>
      <div className="flex gap-2">
        {deleteForm && <DeleteFormControl formId={deleteForm.id} formName={deleteForm.name} />}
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
