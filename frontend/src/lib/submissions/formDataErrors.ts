// Validation errors of an edited submission (#251), as the server returns
// them: "step.field" to message, grouped per section for a build sheet.

export type StepErrors = Record<string, string>;
export type FormDataErrors = Record<string, string | StepErrors>;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  !!value && typeof value === 'object' && !Array.isArray(value);

// Anything but an error map (such as a list of request issues) reads as none.
export const formDataErrorsOf = (details: unknown): FormDataErrors =>
  isRecord(details) ? (details as FormDataErrors) : {};

export const sectionErrors = (errors: FormDataErrors, path: string): StepErrors => {
  const found = errors[path];
  return isRecord(found) ? (found as StepErrors) : {};
};

// One step's errors, keyed by field as StepFields expects them.
export function stepErrors(errors: FormDataErrors, stepId: string): StepErrors {
  const prefix = `${stepId}.`;
  return Object.fromEntries(
    Object.entries(errors).flatMap(([key, message]) =>
      key.startsWith(prefix) && typeof message === 'string' ? [[key.slice(prefix.length), message]] : [],
    ),
  );
}

// Messages of sections that have no inputs to show them next to.
export const unplacedErrors = (errors: FormDataErrors, placed: ReadonlySet<string>): string[] =>
  Object.keys(errors)
    .filter((path) => !placed.has(path))
    .flatMap((path) => Object.values(sectionErrors(errors, path)));
