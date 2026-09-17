// Reusable row-based editor for lists of {label, value, ...} items
// Used for select/radio/checkbox options and unit dropdown entries

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface Column {
  key: string;
  label: string;
  type?: 'text' | 'number';
  placeholder?: string;
}

interface OptionListEditorProps {
  label: string;
  rows: Record<string, any>[];
  columns: Column[];
  onChange: (rows: Record<string, any>[]) => void;
}

export function OptionListEditor({ label, rows, columns, onChange }: OptionListEditorProps) {
  const updateRow = (index: number, key: string, value: any) => {
    const next = rows.map((row, i) => (i === index ? { ...row, [key]: value } : row));
    onChange(next);
  };

  const deleteRow = (index: number) => {
    onChange(rows.filter((_, i) => i !== index));
  };

  const addRow = () => {
    const blank = Object.fromEntries(columns.map(col => [col.key, col.type === 'number' ? 1 : '']));
    onChange([...rows, blank]);
  };

  return (
    <div className="space-y-2">
      <Label className="text-xs">{label}</Label>

      <div className="space-y-2">
        {rows.map((row, index) => (
          <div key={index} className="flex items-end gap-2">
            {columns.map(col => (
              <Input
                key={col.key}
                type={col.type === 'number' ? 'number' : 'text'}
                value={row[col.key] ?? ''}
                onChange={e =>
                  updateRow(
                    index,
                    col.key,
                    col.type === 'number' ? Number(e.target.value) : e.target.value
                  )
                }
                placeholder={col.placeholder || col.label}
                aria-label={`${col.label} for row ${index + 1}`}
                className="bg-white text-xs"
              />
            ))}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => deleteRow(index)}
              aria-label={`Delete row ${index + 1}`}
              className="h-9 w-9 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
            >
              ×
            </Button>
          </div>
        ))}
      </div>

      <Button variant="outline" size="sm" onClick={addRow} className="h-7 text-xs">
        + Add {label.replace(/s$/, '')}
      </Button>
    </div>
  );
}
