// Request body for duplicating a submission. Empty is allowed; replaceDraft
// says the client confirmed their draft in progress may be replaced.
import { z } from 'zod';

export const duplicateBodySchema = z
  .object({ replaceDraft: z.boolean().default(false) })
  .strict();
