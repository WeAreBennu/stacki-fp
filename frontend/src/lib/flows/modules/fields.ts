// Small builders for the seeded build sheet modules, so each module file
// reads like the board it was transcribed from. Relative, type-only imports:
// the root seed script loads these files with bun, without the @/ alias.
import type {
  ComparisonOperator,
  ConditionGroup,
  FieldCondition,
  FormField,
  SelectOption,
} from '../../forms/types';

type Extra = Partial<FormField>;

export const opt = (value: string, label: string): SelectOption => ({ value, label });

export const YES_NO = [opt('yes', 'Yes'), opt('no', 'No')];

export const LENGTH_UNITS = [opt('um', 'µm'), opt('mm', 'mm'), opt('mil', 'mil')];

export const when = (field: string, value: unknown, operator: ComparisonOperator = 'eq'): FieldCondition[] => [
  { field, operator, value },
];

export const anyOf = (...rules: FieldCondition[][]): ConditionGroup => ({ logic: 'OR', rules: rules.flat() });

const required = { validation: { required: true } };

export const radio = (id: string, label: string, options: SelectOption[], extra: Extra = {}): FormField => ({
  id, type: 'radio', label, options, ...required, ...extra,
});

export const yesNo = (id: string, label: string, extra: Extra = {}): FormField => radio(id, label, YES_NO, extra);

export const select = (id: string, label: string, options: SelectOption[], extra: Extra = {}): FormField => ({
  id, type: 'select', label, options, ...required, ...extra,
});

export const checks = (id: string, label: string, options: SelectOption[], extra: Extra = {}): FormField => ({
  id, type: 'checkbox', label, options, multiple: true, ...required, ...extra,
});

export const text = (id: string, label: string, extra: Extra = {}): FormField => ({
  id, type: 'text', label, ...required, ...extra,
});

export const email = (id: string, label: string, extra: Extra = {}): FormField => ({
  id, type: 'email', label, ...required, ...extra,
});

export const longText =(id: string, label: string, extra: Extra = {}): FormField => ({
  id, type: 'textarea', label, ...required, ...extra,
});

// How many of something: whole numbers only. Use measure() for a plain number
// that may be fractional.
export const count = (id: string, label: string, extra: Extra = {}): FormField => ({
  id, type: 'number', label, validation: { required: true, min: 1, integer: true }, ...extra,
});

export const measure = (id: string, label: string, extra: Extra = {}): FormField => ({
  id, type: 'number', label, validation: { required: true, min: 1 }, ...extra,
});

export const length = (id: string, label: string, extra: Extra = {}): FormField => ({
  id, type: 'unit', label, units: LENGTH_UNITS, ...required, ...extra,
});

export const upload = (id: string, label: string, extra: Extra = {}): FormField => ({
  id, type: 'file', label, accept: '.pdf,.doc,.docx,.png,.jpg', ...required, ...extra,
});

export const group = (id: string, label: string, children: FormField[], extra: Extra = {}): FormField => ({
  id, type: 'group', label, children, minRows: 1, maxRows: 25, ...extra,
});

export const optional = { validation: { required: false } };

// An address in separate parts. The state and ZIP labels also fit addresses
// outside the US; the country is only needed there.
export const addressFields = (idPrefix: string, extra: Extra = {}): FormField[] => [
  text(`${idPrefix}_street`, 'Street address', extra),
  text(`${idPrefix}_city`, 'City', extra),
  text(`${idPrefix}_state`, 'State or province', extra),
  text(`${idPrefix}_postal_code`, 'ZIP or postal code', extra),
  text(`${idPrefix}_country`, 'Country', { ...extra, ...optional, helpText: 'Leave blank for the United States.' }),
];

// Traceability, asked the same way in wafer prep and die info. The note box
// being required when "Other" is picked is left to the rules layer.
export const traceability = (stepId: string): FormField[] => [
  radio('traceability', 'Maintain die traceability?', [opt('yes', 'Yes'), opt('no', 'None required')], {
    helpText: 'Examples: die type, x,y',
  }),
  checks('traceability_type', 'Traceability type, pick any', [
    opt('xy', 'X,Y'), opt('die_type', 'Die type'), opt('quadrant', 'Quadrant'), opt('other', 'Other'),
  ], { showIf: when(`${stepId}.traceability`, 'yes') }),
  longText('traceability_note', 'Traceability notes', {
    ...optional,
    helpText: 'Describe "Other" here, or add any details.',
    showIf: when(`${stepId}.traceability`, 'yes'),
  }),
];
