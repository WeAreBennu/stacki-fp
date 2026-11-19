// Field editor: help (or the content of an info block) and the optional
// "I'm not sure" answer (#122).
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { eyebrow } from '@/components/ui/traveler';
import type { FormField } from '@/lib/forms/types';
import { HelpEditor, withHelp } from './HelpEditor';

interface FieldEditorHelpProps {
  field: FormField;
  nested: boolean;
  onUpdate: (field: FormField) => void;
}

// Not for info blocks and groups (no answer of their own), nor group children.
const offersUnsure = (field: FormField, nested: boolean) => !nested && field.type !== 'info' && field.type !== 'group';

function withUnsure(field: FormField, allowUnsure: boolean): FormField {
  const { allowUnsure: _dropped, ...rest } = field;
  return allowUnsure ? { ...rest, allowUnsure } : rest;
}

export function FieldEditorHelp({ field, nested, onUpdate }: FieldEditorHelpProps) {
  const unsureId = `${field.id}-allow-unsure`;
  return (
    <div className="space-y-3">
      <p className={eyebrow}>{field.type === 'info' ? 'Info block content' : 'Help'}</p>
      <HelpEditor
        idBase={field.id}
        textLabel={field.type === 'info' ? 'Content' : 'Help shown behind a Help button'}
        help={field.help}
        onChange={(help) => onUpdate(withHelp(field, help))}
      />
      {offersUnsure(field, nested) && (
        <div className="flex items-center gap-2">
          <Checkbox
            id={unsureId}
            checked={!!field.allowUnsure}
            onCheckedChange={(checked) => onUpdate(withUnsure(field, checked === true))}
          />
          <Label htmlFor={unsureId} className="text-sm">Offer &quot;I&apos;m not sure&quot; (marks the field for QP instead of blocking submit)</Label>
        </div>
      )}
    </div>
  );
}
