// Form Builder Header
// Header with save/cancel actions

import { Button } from '@/components/ui/button';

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
    <div className="flex items-center justify-between">
      <div>
        <h1 className="text-3xl font-bold">
          {isEdit ? 'Edit Form' : 'Create New Form'}
        </h1>
        <p className="text-gray-600">Developer Form Builder</p>
      </div>
      <div className="flex gap-2">
        <Button variant="outline" onClick={onCancel}>
          Cancel
        </Button>
        <Button onClick={onSave} disabled={saving}>
          {saving ? 'Saving...' : 'Save Form'}
        </Button>
      </div>
    </div>
  );
}
