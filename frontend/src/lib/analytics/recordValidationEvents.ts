const MAX_SLUG = 120;
const MAX_FIELD = 200;
const MAX_MESSAGE = 500;

export interface ValidationEventInsert {
  form_slug: string;
  field_key: string;
  error_message: string;
}

function clip(value: string, max: number): string {
  return value.trim().slice(0, max);
}

// Accepts either flat ({ field: message }) or sectioned ({ section: { field: message } }) error maps.
export function flattenValidationErrors(formSlug: string, details: unknown): ValidationEventInsert[] {
  const slug = clip(formSlug, MAX_SLUG);
  if (!slug || !details || typeof details !== 'object' || Array.isArray(details)) return [];

  const rows: ValidationEventInsert[] = [];
  for (const [key, value] of Object.entries(details as Record<string, unknown>)) {
    if (typeof value === 'string') {
      const fieldKey = clip(key, MAX_FIELD);
      const message = clip(value, MAX_MESSAGE);
      if (fieldKey && message) rows.push({ form_slug: slug, field_key: fieldKey, error_message: message });
    } else if (value && typeof value === 'object' && !Array.isArray(value)) {
      for (const [nestedKey, nestedValue] of Object.entries(value as Record<string, unknown>)) {
        if (typeof nestedValue !== 'string') continue;
        const fieldKey = clip(nestedKey ? `${key}.${nestedKey}` : key, MAX_FIELD);
        const message = clip(nestedValue, MAX_MESSAGE);
        if (fieldKey && message) rows.push({ form_slug: slug, field_key: fieldKey, error_message: message });
      }
    }
  }
  return rows;
}

interface InsertClient {
  from: (table: string) => {
    insert: (rows: ValidationEventInsert[]) => PromiseLike<{ error: { message: string } | null }>;
  };
}

// Analytics logging must never alter or fail the validation response returned to the caller.
export async function recordValidationEvents(
  client: InsertClient,
  formSlug: string,
  details: unknown,
): Promise<void> {
  const rows = flattenValidationErrors(formSlug, details);
  if (rows.length === 0) return;
  try {
    const { error } = await client.from('form_validation_events').insert(rows);
    if (error) console.error('Failed to record validation events:', error.message);
  } catch (err) {
    console.error('Failed to record validation events:', err);
  }
}
