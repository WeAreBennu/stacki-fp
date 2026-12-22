// Form builder types
// Multi-step form system with cross-step conditional logic

import type { FlowScope } from '@/lib/flows/types';
import type { FieldRule } from './ruleTypes';

// form: a standalone form. module: a reusable step set used by flows.
// flow: a multi-section flow (build sheet).
export type FormKind = 'form' | 'module' | 'flow';

export type FieldType =
  | 'text'
  | 'number'
  | 'email'
  | 'tel'
  | 'date'
  | 'select'
  | 'radio'
  | 'checkbox'
  | 'textarea'
  | 'file'
  | 'unit' // number + unit dropdown (e.g., "10 mm")
  | 'group' // repeatable rows of child fields (see children/minRows/maxRows)
  | 'info' // content only (#122): label as title, help as body; holds no answer
  | 'pin1_orientation'; // visual 4-corner Pin 1 + marking orientation (#283)

export type ComparisonOperator = 'eq' | 'neq' | 'gt' | 'gte' | 'lt' | 'lte' | 'in' | 'contains' | 'regex';

export interface FieldCondition {
  // Reference to a field in a previous step
  field: string; // e.g., "step_1.service_type"
  operator: ComparisonOperator;
  value: any;
}

export type LogicOperator = 'AND' | 'OR';

// A condition over the rows of a repeatable group. See groupConditions.ts.
export type GroupAggregate =
  | { kind: 'anyRow'; child: string }
  | { kind: 'allRows'; child: string }
  | { kind: 'sumOf'; child: string };

export interface GroupRowRule {
  aggregate: { kind: 'anyRow' | 'allRows'; child: string };
  operator: ComparisonOperator;
  value: any;
  message?: string;
}

export interface GroupCondition {
  field: string; // "step.group"
  aggregate: GroupAggregate;
  operator: ComparisonOperator;
  value: any;
}

// A group of rules (conditions or nested groups) combined with AND/OR logic
export interface ConditionGroup {
  logic: LogicOperator;
  rules: Array<FieldCondition | GroupCondition | ConditionGroup>;
}

// showIf accepts either a flat list of conditions (legacy shape, implicit AND)
// or a ConditionGroup for AND/OR/nested logic
export type ShowIfCondition = Array<FieldCondition | GroupCondition> | ConditionGroup;

export interface FieldValidation {
  // Group only: the sum of a child over the rows must equal another field
  // of the same step (e.g. seal lot quantities equal the total quantity).
  sumOf?: { child: string; equalsField: string };
  // Group only: each rule must hold over the rows (same shape as a row
  // condition, limited to anyRow and allRows). Failing it reports `message`.
  rows?: GroupRowRule[];
  required?: boolean;
  requiredMessage?: string;
  min?: number;
  // Unit fields only: the unit min/max are written in (one of the field's
  // units). Unset means the first listed unit.
  minUnit?: string;
  minMessage?: string;
  max?: number;
  maxUnit?: string;
  maxMessage?: string;
  // Number fields only: refuse a fraction.
  integer?: boolean;
  pattern?: string;
  patternMessage?: string;
  message?: string; // Legacy fallback
  custom?: string; // Custom validation function name
}

export interface SelectOption {
  label: string;
  value: string;
  // Conditional option (#117): offered only while this holds, same format
  // as a field's showIf. Top-level fields only, not group children.
  showIf?: ShowIfCondition;
  // While the condition fails: 'hide' the option (default), or 'disable' it,
  // shown greyed out with the reason so the user sees an answer caused it.
  whenUnavailable?: 'hide' | 'disable';
  // Why the option is unavailable: shown next to a disabled option, and when
  // a chosen value is cleared or refused.
  unavailableMessage?: string;
}

export interface UnitOption {
  label: string;
  value: string;
  conversionFactor?: number; // For unit conversion
}

// Field or step help (#122). `text` is plain text with a small markup:
// blank lines split paragraphs, lines starting "- " make a list, and
// [label](https://...) makes a link. `image` is a data URL uploaded in the
// builder; its alt text is required.
export interface HelpImage {
  src: string;
  alt: string;
}

export interface FieldHelp {
  text?: string;
  image?: HelpImage;
}

export interface RowToggle {
  id: string;
  label: string;
  // The child field the toggle acts on.
  childId: string;
  // 'shared': when checked, the child shows once above the rows and its
  // value is written to every row ("the same for all wafers").
  // 'waive': when checked, the child is hidden in every row.
  mode: 'shared' | 'waive';
}

export interface FormField {
  id: string;
  // Builder-only: the id still follows the label (new, unsaved field).
  // Stripped before saving so saved field ids never change.
  idAuto?: boolean;
  type: FieldType;
  label: string;
  // Switched off (#123): left out of new drafts without deleting it, so
  // orders pinned to an earlier revision keep showing it.
  disabled?: boolean;
  placeholder?: string;
  helpText?: string;
  // Rich help behind a disclosure button (#122); an info block shows it inline.
  help?: FieldHelp;
  // Offer "I'm not sure, QP will help" (#122): the field is then marked for
  // QP instead of blocking submit. Top-level fields only.
  allowUnsure?: boolean;
  defaultValue?: any;
  
  // Validation
  validation?: FieldValidation;
  
  // Conditional visibility
  showIf?: ShowIfCondition;

  // Field-specific config
  options?: SelectOption[]; // For select, radio, checkbox
  units?: UnitOption[]; // For unit type
  // Unit type: never filled with the order's default unit (lib/flows/defaultUnit.ts),
  // for a measurement usually given in another unit, e.g. wafer diameter.
  ownUnit?: boolean;
  accept?: string; // For file type
  multiple?: boolean; // For file, checkbox
  
  // Repeatable group (type 'group' only). Each row is an object keyed by
  // child field id. Row count is minRows..maxRows (maxRows defaults to 25).
  children?: FormField[];
  minRows?: number;
  maxRows?: number;
  // Group-level toggles: a toggle collapses one child to a single value
  // shared by all rows (e.g. "Lot number is the same for all wafers").
  rowToggles?: RowToggle[];

  // Internal (QP only, #121): never sent to clients; only admin and developer
  // users see and edit it, on the submission detail page.
  internal?: boolean;

  // Linked field (#120): shows, read-only, the value of a field asked earlier
  // while that source is active; editable otherwise.
  linkedTo?: FieldLink;

  // Auto-calculation
  calculate?: {
    formula: string; // e.g., "step_1.width + step_1.street_width"
    dependencies: string[]; // Fields this depends on
    // The unit the result is shown in. Unit fields in the formula are
    // converted to their family base unit (microns for length) first.
    unit?: string;
  };
}

export interface FieldLink {
  // The source field, same syntax as a showIf reference.
  ref: string;
  // Where it is asked, for the note "From <source>", e.g. "Back grinding and dicing".
  source: string;
  // The link is active only while this holds (and the source has an answer).
  when?: ShowIfCondition;
  // A plain number source (a calculated field) is read in this unit.
  unit?: string;
}

export interface FormStep {
  id: string;
  title: string;
  description?: string;
  // Switched off (#123): left out of new drafts, see FormField.disabled.
  disabled?: boolean;
  // Section help with an optional image (#122), shown under the description.
  help?: FieldHelp;

  // Conditional step visibility
  showIf?: ShowIfCondition;

  fields: FormField[];

  // Cross-field rules checked on this step (see ruleTypes.ts).
  rules?: FieldRule[];

  // Internal (QP only, #121): the whole step is hidden from clients.
  internal?: boolean;
}

export interface FormSchema {
  id: string;
  name: string;
  // URL slug: page routes use /forms/<slug>, never the id (AGENTS.md).
  slug: string;
  description?: string;
  // QP document number and revision (e.g. "FM-1234" / "A"). Optional since
  // legacy forms predate these columns.
  documentNumber?: string;
  documentRevision?: string;
  version: number;
  kind?: FormKind; // always set by toFormSchema (defaults to 'form')
  steps: FormStep[];
  
  // Metadata
  created_at: string;
  updated_at: string;
  created_by: string;
}

export interface FormDraft {
  id: string;
  form_id: string;
  user_id: string;
  
  // Current progress
  current_step: number;
  completed_steps: number[];
  
  // Form data by step
  data: Record<string, Record<string, any>>; // { step_id: { field_id: value } }
  
  // Metadata
  created_at: string;
  updated_at: string;
  last_saved_at: string;
}

export interface FormSubmission {
  id: string;
  form_id: string;
  user_id: string;
  
  // Complete form data
  data: Record<string, Record<string, any>>;
  
  // Metadata
  status: 'draft' | 'submitted' | 'processing' | 'completed';
  submitted_at?: string;
  created_at: string;
  updated_at: string;
}

// Evaluation context for conditional logic
export interface EvaluationContext {
  formData: Record<string, Record<string, any>>;
  currentStep: number;
  // The form schema id - needed by file fields to namespace uploads per form.
  formId?: string;
  // Flow sections: the answers the section's conditions read from.
  scope?: FlowScope;
}

// What a 'file' field stores in form_data once the upload completes -
// never the raw browser File object, which JSON.stringify silently drops.
export interface UploadedFileRef {
  path: string;
  name: string;
  size: number;
}

// Validation result
export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>; // { field_id: error_message }
}
