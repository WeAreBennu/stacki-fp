// Form builder types
// Multi-step form system with cross-step conditional logic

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
  | 'unit'; // number + unit dropdown (e.g., "10 mm")

export type ComparisonOperator = 'eq' | 'neq' | 'gt' | 'gte' | 'lt' | 'lte' | 'in' | 'contains';

export interface FieldCondition {
  // Reference to a field in a previous step
  field: string; // e.g., "step_1.service_type"
  operator: ComparisonOperator;
  value: any;
}

export interface FieldValidation {
  required?: boolean;
  requiredMessage?: string;
  min?: number;
  minMessage?: string;
  max?: number;
  maxMessage?: string;
  pattern?: string;
  patternMessage?: string;
  message?: string; // Legacy fallback
  custom?: string; // Custom validation function name
}

export interface SelectOption {
  label: string;
  value: string;
}

export interface UnitOption {
  label: string;
  value: string;
  conversionFactor?: number; // For unit conversion
}

export interface FormField {
  id: string;
  type: FieldType;
  label: string;
  placeholder?: string;
  helpText?: string;
  defaultValue?: any;
  
  // Validation
  validation?: FieldValidation;
  
  // Conditional visibility
  showIf?: FieldCondition[];
  
  // Field-specific config
  options?: SelectOption[]; // For select, radio, checkbox
  units?: UnitOption[]; // For unit type
  accept?: string; // For file type
  multiple?: boolean; // For file, checkbox
  
  // Auto-calculation
  calculate?: {
    formula: string; // e.g., "step_1.width + step_1.street_width"
    dependencies: string[]; // Fields this depends on
  };
}

export interface FormStep {
  id: string;
  title: string;
  description?: string;
  
  // Conditional step visibility
  showIf?: FieldCondition[];
  
  fields: FormField[];
}

export interface FormSchema {
  id: string;
  name: string;
  description?: string;
  version: number;
  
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
}

// Validation result
export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>; // { field_id: error_message }
}
