// Audit log types
// Part of Issue #16 - Create Audit Log Viewer

export type AuditAction = 'INSERT' | 'UPDATE' | 'DELETE' | 'VIEW';

export type ResourceType = 
  | 'user' 
  | 'submission' 
  | 'form' 
  | 'profile'
  | 'company'
  | 'permission'
  | 'submission_edit_request'
  | 'api_key';

export interface AuditLog {
  id: string;
  user_id: string | null;
  action: AuditAction;
  resource_type: ResourceType;
  resource_id: string | null;
  old_data: Record<string, any> | null;
  new_data: Record<string, any> | null;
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
