// Group-level row toggles: one checkbox per toggle. The checkbox state is
// owned by GroupField; this component only reports changes.

import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import type { RowToggle } from '@/lib/forms/types';

interface GroupTogglesProps {
  groupId: string;
  toggles: RowToggle[];
  checked: Record<string, boolean>;
  onToggle: (toggle: RowToggle, on: boolean) => void;
}

export function GroupToggles({ groupId, toggles, checked, onToggle }: GroupTogglesProps) {
  if (toggles.length === 0) return null;
  return (
    <div className="flex flex-col gap-3">
      {toggles.map((toggle) => {
        const id = `${groupId}-toggle-${toggle.id}`;
        return (
          <div key={toggle.id} className="flex items-center gap-2">
            <Checkbox
              id={id}
              checked={!!checked[toggle.id]}
              onCheckedChange={(on) => onToggle(toggle, on === true)}
            />
            <Label htmlFor={id} className="font-normal">{toggle.label}</Label>
          </div>
        );
      })}
    </div>
  );
}
