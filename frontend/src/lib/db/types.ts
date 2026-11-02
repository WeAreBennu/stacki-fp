// Database types for Supabase tables
// Generated from database schema

export interface Database {
  public: {
    Tables: {
      customers: {
        Row: {
          id: string;
          email: string;
          company_name: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          email: string;
          company_name?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          company_name?: string | null;
          updated_at?: string;
        };
      };
      build_sheets: {
        Row: {
          id: string;
          customer_id: string;
          sheet_type: 'air-cavity' | 'solid-state' | 'hybrid' | 'custom';
          status: 'draft' | 'submitted' | 'processing' | 'completed' | 'cancelled';
          form_data: Record<string, any>;
          created_at: string;
          updated_at: string;
          submitted_at: string | null;
          version: number;
        };
        Insert: {
          id?: string;
          customer_id: string;
          sheet_type: 'air-cavity' | 'solid-state' | 'hybrid' | 'custom';
          status?: 'draft' | 'submitted' | 'processing' | 'completed' | 'cancelled';
          form_data: Record<string, any>;
          created_at?: string;
          updated_at?: string;
          submitted_at?: string | null;
          version?: number;
        };
        Update: {
          id?: string;
          customer_id?: string;
          sheet_type?: 'air-cavity' | 'solid-state' | 'hybrid' | 'custom';
          status?: 'draft' | 'submitted' | 'processing' | 'completed' | 'cancelled';
          form_data?: Record<string, any>;
          updated_at?: string;
          submitted_at?: string | null;
          version?: number;
        };
      };
      audit_log: {
        Row: {
          id: string;
          table_name: string;
          record_id: string;
          action: 'INSERT' | 'UPDATE' | 'DELETE' | 'VIEW';
          old_data: Record<string, any> | null;
          new_data: Record<string, any> | null;
          user_id: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          table_name: string;
          record_id: string;
          action: 'INSERT' | 'UPDATE' | 'DELETE' | 'VIEW';
          old_data?: Record<string, any> | null;
          new_data?: Record<string, any> | null;
          user_id?: string | null;
          created_at?: string;
        };
        Update: never; // Audit log is append-only
      };
    };
    Views: {};
    Functions: {};
    Enums: {};
  };
}
