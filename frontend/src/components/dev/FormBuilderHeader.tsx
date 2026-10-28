// Form Builder Header
// Page header for the builder: eyebrow, title, Cancel and Save form.

import { Button } from '@/components/ui/button';
import { eyebrow, pageHeader, pageTitle } from '@/components/ui/traveler';

interface FormBuilderHeaderProps {
  isEdit: boolean;
  saving: boolean;
  onSave: () => void;
  onCancel: () => void;
}

export function FormBuilderHeader({
  isEdit,
  saving,
  onSave,
  onCancel,
}: FormBuilderHeaderProps) {
  return (
    <header className={pageHeader}>
      <div>
        <p className={eyebrow}>Developer · Forms · {isEdit ? 'Edit' : 'New'}</p>
        <h1 className={pageTitle}>{isEdit ? 'Edit form' : 'New form'}</h1>
      </div>
      <div className="flex gap-2">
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
