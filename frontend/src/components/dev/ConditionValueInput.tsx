// The Value input for a single condition row: a boolean select for a single
// checkbox field, an options select for a field with predefined options, or
// free text otherwise.

import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import type { AvailableField } from './conditionalLogicShared';

interface ConditionValueInputProps {
  value: unknown;
  operator: string;
  fieldInfo: AvailableField | undefined;
  isBooleanCheckbox: boolean;
  onChange: (value: unknown) => void;
}

export function ConditionValueInput({ value, operator, fieldInfo, isBooleanCheckbox, onChange }: ConditionValueInputProps) {
  const hasOptions = (fieldInfo?.options?.length ?? 0) > 0;
  const showValueDropdown = hasOptions && ['eq', 'neq', 'in'].includes(operator);
  const isRegex = operator === 'regex';
  const hasInvalidBooleanValue = isBooleanCheckbox && typeof value !== 'boolean' && value !== '';

  return (
    <div>
      <Label className="text-xs text-gray-600">Value</Label>
      {isBooleanCheckbox ? (
        <Select value={String(value)} onValueChange={next => onChange(next === 'true')}>
          <SelectTrigger className="bg-white text-sm" aria-label="Value">
            <SelectValue placeholder="Select a value..." />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="true">True</SelectItem>
            <SelectItem value="false">False</SelectItem>
          </SelectContent>
        </Select>
      ) : showValueDropdown ? (
        <Select value={String(value)} onValueChange={onChange}>
          <SelectTrigger className="bg-white text-sm" aria-label="Value">
            <SelectValue placeholder="Select a value..." />
          </SelectTrigger>
          <SelectContent>
            {fieldInfo?.options?.map(option => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      ) : (
        <Input
          value={String(value)}
          onChange={e => onChange(e.target.value)}
          placeholder={isRegex ? 'e.g., ^[A-Z0-9]+$' : 'Enter value...'}
          aria-label="Value"
          className={isRegex ? 'bg-white text-sm font-mono' : 'bg-white text-sm'}
          type={fieldInfo?.fieldType === 'number' ? 'number' : 'text'}
        />
      )}
      {hasInvalidBooleanValue && (
        <p aria-live="polite" className="text-xs text-red-600 mt-1">
          Saved value needs to be reselected for this field type.
        </p>
      )}
    </div>
  );
}
