// Audit log service
// Part of Issue #16 - Create Audit Log Viewer

import { createServerClient } from '@/lib/db/supabase';
import type {
  AuditLog,
  AuditLogWithUser,
  AuditAction,
  ResourceType,
  AuditFilters,
  AuditListResponse,
  AuditDiff,
} from './types';

const supabase = createServerClient();

export async function createAuditLogEntry(entry: {
  user_id: string;
  action: AuditAction;
  resource_type: ResourceType;
  resource_id: string;
  old_data?: Record<string, any> | null;
  new_data?: Record<string, any> | null;
}): Promise<void> {
  const { error } = await supabase.from('audit_log').insert(entry);

  if (error) {
    throw new Error(error.message);
  }
}

export async function listAuditLogs(
  filters: AuditFilters
): Promise<AuditListResponse> {
  const page = filters.page || 1;
  const limit = filters.limit || 50;
  const offset = (page - 1) * limit;

  let query = supabase
    .from('audit_log')
    .select('*', { count: 'exact' });

  if (filters.user_id) {
    query = query.eq('user_id', filters.user_id);
  }

  if (filters.action && filters.action.length > 0) {
    query = query.in('action', filters.action);
  }

  if (filters.resource_type && filters.resource_type.length > 0) {
    query = query.in('resource_type', filters.resource_type);
  }

  if (filters.date_from) {
    query = query.gte('created_at', filters.date_from);
  }

  if (filters.date_to) {
    query = query.lte('created_at', filters.date_to);
  }

  query = query
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1);

  const { data, error, count } = await query;

  if (error) {
    throw new Error(error.message);
  }

  // Fetch user details for each log entry
  const logs: AuditLogWithUser[] = await Promise.all(
    (data || []).map(async (item: any) => {
      let user_email = null;
      let user_role = null;

      if (item.user_id) {
        const { data: user } = await supabase
          .from('profiles')
          .select('email, role')
          .eq('id', item.user_id)
          .single();

        user_email = user?.email || null;
        user_role = user?.role || null;
      }

      return {
        ...item,
        user_email,
        user_role,
      };
    })
  );

  return {
    logs,
    total: count || 0,
    page,
    limit,
    totalPages: Math.ceil((count || 0) / limit),
  };
}

export async function getAuditLog(id: string): Promise<AuditLogWithUser | null> {
  const { data, error } = await supabase
    .from('audit_log')
    .select('*')
    .eq('id', id)
    .single();

  if (error) {
    if (error.code === 'PGRST116') {
      return null;
    }
    throw new Error(error.message);
  }

  if (!data) {
    return null;
  }

  // Fetch user details
  let user_email = null;
  let user_role = null;

  if (data.user_id) {
    const { data: user } = await supabase
      .from('profiles')
      .select('email, role')
      .eq('id', data.user_id)
      .single();

    user_email = user?.email || null;
    user_role = user?.role || null;
  }

  return {
    ...data,
    user_email,
    user_role,
  };
}

export function calculateDiff(
  oldData: Record<string, any> | null,
  newData: Record<string, any> | null
): AuditDiff[] {
  if (!oldData && !newData) return [];
  if (!oldData) {
    // INSERT - all fields are new
    return Object.keys(newData || {}).map(field => ({
      field,
      old_value: null,
      new_value: newData![field],
      changed: true,
    }));
  }
  if (!newData) {
    // DELETE - all fields are removed
    return Object.keys(oldData).map(field => ({
      field,
      old_value: oldData[field],
      new_value: null,
      changed: true,
    }));
  }

  // UPDATE - compare fields
  const allFields = new Set([
    ...Object.keys(oldData),
    ...Object.keys(newData),
  ]);

  return Array.from(allFields).map(field => {
    const oldValue = oldData[field];
    const newValue = newData[field];
    const changed = JSON.stringify(oldValue) !== JSON.stringify(newValue);

    return {
      field,
      old_value: oldValue,
      new_value: newValue,
      changed,
    };
  }).filter(diff => diff.changed); // Only return changed fields
}
