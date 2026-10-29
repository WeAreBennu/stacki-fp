// Builder for a group's row toggles: a label, the child it acts on, and the
// mode (shared: one value for all rows; waive: the child is not needed).

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { FormField, RowToggle } from '@/lib/forms/types';

const MODES: { value: RowToggle['mode']; label: string }[] = [
  { value: 'shared', label: 'Same value for all rows' },
  { value: 'waive', label: 'Waive (not needed)' },
];

export function GroupToggleEditor({ field, onUpdate }: { field: FormField; onUpdate: (field: FormField) => void }) {
  const toggles = field.rowToggles ?? [];
  const children = field.children ?? [];
  const setToggles = (next: RowToggle[]) => onUpdate({ ...field, rowToggles: next });
  const patch = (index: number, change: Partial<RowToggle>) =>
    setToggles(toggles.map((toggle, i) => (i === index ? { ...toggle, ...change } : toggle)));

  const add = () => {
    let n = toggles.length + 1;
    while (toggles.some((t) => t.id === `toggle_${n}`)) n++;
    setToggles([...toggles, { id: `toggle_${n}`, label: `Toggle ${n}`, childId: children[0].id, mode: 'shared' }]);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground">Row toggles</span>
        <Button type="button" size="sm" variant="outline" onClick={add} disabled={children.length === 0}>
          Add row toggle
        </Button>
      </div>
      {toggles.map((toggle, index) => (
        <div key={toggle.id} className="rounded-lg border border-border bg-card p-3 space-y-2">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label className="text-xs">Toggle label</Label>
              <Input
                aria-label="Toggle label"
                value={toggle.label}
                onChange={(e) => patch(index, { label: e.target.value })}
                className="bg-card"
              />
            </div>
            <div>
              <Label className="text-xs">Toggle child</Label>
              <Select value={toggle.childId} onValueChange={(childId) => patch(index, { childId: childId ?? '' })}>
                <SelectTrigger aria-label="Toggle child" className="bg-card">
                  <SelectValue placeholder="Choose a child field" />
                </SelectTrigger>
                <SelectContent>
                  {children.map((child) => (
                    <SelectItem key={child.id} value={child.id}>
                      {child.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="flex items-end gap-3">
            <div className="flex-1">
              <Label className="text-xs">Toggle mode</Label>
              <Select value={toggle.mode} onValueChange={(mode) => patch(index, { mode: mode as RowToggle['mode'] })}>
                <SelectTrigger aria-label="Toggle mode" className="bg-card">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {MODES.map((mode) => (
                    <SelectItem key={mode.value} value={mode.value}>
                      {mode.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              aria-label={`Remove toggle ${index + 1}`}
              onClick={() => setToggles(toggles.filter((_, i) => i !== index))}
            >
              Remove
            </Button>
          </div>
        </div>
      ))}
    </div>
  );
}
