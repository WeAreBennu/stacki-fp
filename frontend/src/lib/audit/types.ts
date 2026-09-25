// Audit log types
// Part of Issue #16 - Create Audit Log Viewer

// VIEW records a read of ITAR controlled data.
export type AuditAction = 'INSERT' | 'UPDATE' | 'DELETE' | 'VIEW';

export type ResourceType = 
  | 'user' 
  | 'submission' 
  | 'form' 
  | 'profile'
  | 'permission'
  | 'setting';

export interface AuditLog {
  id: string;
  user_id: string | null;
  action: AuditAction;
  resource_type: ResourceType;
  resource_id: string | null;
  old_data: Record<string, any> | null;
  new_data: Record<string, any> | null;
  // Entry about an ITAR controlled submission: US persons only.
  itar_controlled: boolean;
  created_at: string;
}

export interface AuditLogWithUser extends AuditLog {
  user_email: string | null;
  user_role: string | null;
}

export interface AuditFilters {
  user_id?: string;
  action?: AuditAction[];
  resource_type?: ResourceType[];
  date_from?: string;
  date_to?: string;
  page?: number;
  limit?: number;
  // Set by the API from the caller, never from the query string.
  include_controlled?: boolean;
}

export interface AuditListResponse {
  logs: AuditLogWithUser[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface AuditDiff {
  field: string;
  old_value: any;
  new_value: any;
  changed: boolean;
}
