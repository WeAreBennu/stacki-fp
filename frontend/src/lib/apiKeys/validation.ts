// Zod schemas for the admin API key routes. The name limit matches the
// api_keys_name_length CHECK in supabase/migrations/20261207120000_api_keys.sql.

import { z } from 'zod';

export const API_KEY_NAME_MAX = 100;

export const createApiKeySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Name is required')
    .max(API_KEY_NAME_MAX, `Name must be at most ${API_KEY_NAME_MAX} characters`),
});

export const apiKeyIdSchema = z.uuid('Invalid API key ID');

export type CreateApiKeyInput = z.infer<typeof createApiKeySchema>;
