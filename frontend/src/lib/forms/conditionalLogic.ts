// Conditional logic engine
// Evaluates field and step visibility based on previous step data

import type { FieldCondition, EvaluationContext, ComparisonOperator, ConditionGroup, ShowIfCondition } from './types';
import { evaluateMultiSelectOperator, toList } from './multiSelectOperator';

export function isConditionGroup(rule: FieldCondition | ConditionGroup): rule is ConditionGroup {
  return 'logic' in rule && 'rules' in rule;
}

export function evaluateConditionGroup(group: ConditionGroup, context: EvaluationContext): boolean {
  const results = group.rules.map(rule =>
    isConditionGroup(rule) ? evaluateConditionGroup(rule, context) : evaluateCondition(rule, context)
  );

  return group.logic === 'OR' ? results.some(Boolean) : results.every(Boolean);
}

export function evaluateCondition(
  condition: FieldCondition,
  context: EvaluationContext
): boolean {
  const { field, operator, value } = condition;
  
  // Parse field reference (e.g., "step_1.service_type")
  const [stepId, fieldId] = field.split('.');
  
  if (!stepId || !fieldId) {
    console.warn(`Invalid field reference: ${field}`);
    return false;
  }
  
  // Get the field value from context
  const fieldValue = context.formData[stepId]?.[fieldId];
  
  if (fieldValue === undefined) {
    return false;
  }
  
  // Evaluate based on operator
  return evaluateOperator(fieldValue, operator, value);
}

export function evaluateOperator(
  fieldValue: any,
  operator: ComparisonOperator,
  compareValue: any
): boolean {
  if (Array.isArray(fieldValue)) {
    const result = evaluateMultiSelectOperator(fieldValue, operator, compareValue);
    if (result !== undefined) return result;
  }

  switch (operator) {
    case 'eq':
      return fieldValue === compareValue;
    
    case 'neq':
      return fieldValue !== compareValue;
    
    case 'gt':
      return Number(fieldValue) > Number(compareValue);
    
    case 'gte':
      return Number(fieldValue) >= Number(compareValue);
    
    case 'lt':
      return Number(fieldValue) < Number(compareValue);
    
    case 'lte':
      return Number(fieldValue) <= Number(compareValue);
    
    case 'in':
      // The rule editor saves a single option value, not a list
      return toList(compareValue).includes(fieldValue);
    
    case 'contains':
      if (typeof fieldValue !== 'string') {
        return false;
      }
      return fieldValue.includes(String(compareValue));

    case 'regex':
      try {
        return new RegExp(String(compareValue)).test(String(fieldValue));
      } catch {
        return false;
      }

    default:
      console.warn(`Unknown operator: ${operator}`);
      return false;
  }
}

export function evaluateConditions(
  conditions: ShowIfCondition | undefined,
  context: EvaluationContext
): boolean {
  if (!conditions) {
    return true; // No conditions means always visible
  }

  if (Array.isArray(conditions)) {
    if (conditions.length === 0) return true;
    // Legacy shape: a flat list is implicitly AND-combined
    return conditions.every(condition => evaluateCondition(condition, context));
  }

  return evaluateConditionGroup(conditions, context);
}

export function shouldShowField(
  field: { showIf?: ShowIfCondition },
  context: EvaluationContext
): boolean {
  return evaluateConditions(field.showIf, context);
}

export function shouldShowStep(
  step: { showIf?: ShowIfCondition },
  context: EvaluationContext
): boolean {
  return evaluateConditions(step.showIf, context);
}

// Calculate field value based on formula
export function calculateFieldValue(
  formula: string,
  dependencies: string[],
  context: EvaluationContext
): number | null {
  try {
    // Build a safe evaluation context
    const values: Record<string, any> = {};
    
    for (const dep of dependencies) {
      const [stepId, fieldId] = dep.split('.');
      const value = context.formData[stepId]?.[fieldId];
      
      if (value === undefined || value === null) {
        return null; // Missing dependency
      }
      
      // Store as safe variable name
      const varName = dep.replace('.', '_');
      values[varName] = Number(value);
    }
    
    // Replace field references in formula with variable names
    let safeFormula = formula;
    for (const dep of dependencies) {
      const varName = dep.replace('.', '_');
      safeFormula = safeFormula.replace(new RegExp(dep.replace('.', '\\.'), 'g'), varName);
    }
    
    // Evaluate formula (basic math operations only)
    // This is a simplified version - in production, use a proper expression parser
    const result = evaluateFormula(safeFormula, values);
    
    return result;
  } catch (error) {
    console.error('Formula evaluation error:', error);
    return null;
  }
}

function evaluateFormula(formula: string, values: Record<string, number>): number {
  // Replace variable names with their values
  let expression = formula;
  for (const [key, value] of Object.entries(values)) {
    expression = expression.replace(new RegExp(`\\b${key}\\b`, 'g'), String(value));
  }
  
  // Basic safety check - only allow numbers and operators
  if (!/^[\d\s+\-*/.()]+$/.test(expression)) {
    throw new Error('Invalid formula: contains unsafe characters');
  }
  
  // Evaluate using Function constructor (safer than eval)
  // In production, use a proper math expression parser library
  const func = new Function(`return ${expression}`);
  return func();
}
