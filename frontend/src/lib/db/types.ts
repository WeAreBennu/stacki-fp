// Database types for Supabase tables
// Generated from database schema

export interface Database {
  public: {
    Tables: {
      // Client companies (#198): supabase/migrations/20261119140000_companies.sql
      companies: {
        Row: {
          id: string;
          name: string;
          slug: string;
          billing_line1: string | null;
          billing_line2: string | null;
          billing_city: string | null;
          billing_region: string | null;
          billing_postal_code: string | null;
          billing_country: string | null;
          shipping_line1: string | null;
          shipping_line2: string | null;
          shipping_city: string | null;
          shipping_region: string | null;
          shipping_postal_code: string | null;
          shipping_country: string | null;
          main_phone: string | null;
          contact_email: string | null;
          notes: string | null;
          main_contact_id: string | null;
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          slug: string;
          billing_line1?: string | null;
          billing_line2?: string | null;
          billing_city?: string | null;
          billing_region?: string | null;
          billing_postal_code?: string | null;
          billing_country?: string | null;
          shipping_line1?: string | null;
          shipping_line2?: string | null;
          shipping_city?: string | null;
          shipping_region?: string | null;
          shipping_postal_code?: string | null;
          shipping_country?: string | null;
          main_phone?: string | null;
          contact_email?: string | null;
          notes?: string | null;
          main_contact_id?: string | null;
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          name?: string;
          slug?: string;
          billing_line1?: string | null;
          billing_line2?: string | null;
          billing_city?: string | null;
          billing_region?: string | null;
          billing_postal_code?: string | null;
          billing_country?: string | null;
          shipping_line1?: string | null;
          shipping_line2?: string | null;
          shipping_city?: string | null;
          shipping_region?: string | null;
          shipping_postal_code?: string | null;
          shipping_country?: string | null;
          main_phone?: string | null;
          contact_email?: string | null;
          notes?: string | null;
          main_contact_id?: string | null;
          is_active?: boolean;
          updated_at?: string;
        };
      };
      // Account profiles (only the columns the app relies on are listed).
      profiles: {
        Row: {
          id: string;
          email: string;
          role: 'client' | 'admin' | 'developer';
          company_id: string | null;
          first_name: string | null;
          last_name: string | null;
          job_title: string | null;
          phone: string | null;
          secondary_contact_name: string | null;
          secondary_contact_email: string | null;
          secondary_contact_phone: string | null;
          is_active: boolean;
          must_change_password: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email: string;
          role: 'client' | 'admin' | 'developer';
          company_id?: string | null;
          is_active?: boolean;
          must_change_password?: boolean;
        };
        Update: {
          email?: string;
          role?: 'client' | 'admin' | 'developer';
          company_id?: string | null;
          first_name?: string | null;
          last_name?: string | null;
          job_title?: string | null;
          phone?: string | null;
          secondary_contact_name?: string | null;
          secondary_contact_email?: string | null;
          secondary_contact_phone?: string | null;
          is_active?: boolean;
          must_change_password?: boolean;
        };
      };
      build_sheets: {
        Row: {
          company_id: string | null;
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
          company_id?: string | null;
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
      // Public API keys: supabase/migrations/20261207120000_api_keys.sql.
      // Service role only (RLS on, no policies); key_hash is SHA-256 hex.
      api_keys: {
        Row: {
          id: string;
          name: string;
          prefix: string;
          key_hash: string;
          created_by: string | null;
          created_at: string;
          last_used_at: string | null;
          revoked_at: string | null;
        };
        Insert: {
          id?: string;
          name: string;
          prefix: string;
          key_hash: string;
          created_by?: string | null;
          created_at?: string;
          last_used_at?: string | null;
          revoked_at?: string | null;
        };
        Update: {
          name?: string;
          last_used_at?: string | null;
          revoked_at?: string | null;
        };
      };
      // Stored submission PDFs (20261207130000). Service role only.
      submission_pdfs: {
        Row: {
          build_sheet_id: string;
          copy: 'customer' | 'internal';
          storage_path: string;
          sheet_version: number;
          sheet_updated_at: string;
          internal_version: number | null;
          generated_at: string;
        };
        Insert: {
          build_sheet_id: string;
          copy: 'customer' | 'internal';
          storage_path: string;
          sheet_version: number;
          sheet_updated_at: string;
          internal_version?: number | null;
          generated_at?: string;
        };
        Update: {
          storage_path?: string;
          sheet_version?: number;
          sheet_updated_at?: string;
          internal_version?: number | null;
          generated_at?: string;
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
    Functions: {
      company_members: {
        Args: { target_company: string };
        Returns: {
          id: string;
          email: string;
          first_name: string | null;
          last_name: string | null;
          role: string;
          is_active: boolean;
          last_sign_in_at: string | null;
        }[];
      };
    };
    Enums: {};
  };
}
