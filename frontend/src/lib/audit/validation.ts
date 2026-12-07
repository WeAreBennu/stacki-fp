// Audit log validation schemas
// Part of Issue #16 - Create Audit Log Viewer

import { z } from 'zod';

export const auditActionSchema = z.enum(['INSERT', 'UPDATE', 'DELETE', 'VIEW']);

export const resourceTypeSchema = z.enum([
  'user',
  'submission',
  'form',
  'profile',
  'company',
  'permission',
  'api_key',
]);

export const auditFiltersSchema = z.object({
  user_id: z.string().uuid().optional(),
  action: z.array(auditActionSchema).optional(),
  resource_type: z.array(resourceTypeSchema).optional(),
  date_from: z.string().datetime().optional(),
  date_to: z.string().datetime().optional(),
  page: z.number().int().positive().default(1),
  limit: z.number().int().positive().max(100).default(50),
});

export const auditIdSchema = z.object({
  id: z.string().uuid('Invalid audit log ID format'),
});

export type AuditFilters = z.infer<typeof auditFiltersSchema>;
