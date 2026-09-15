-- Create profiles table
-- Extends auth.users with role and metadata
-- Part of Milestone 2: Admin & Permissions

-- Create enum for user roles
CREATE TYPE user_role AS ENUM ('client', 'admin', 'developer');

-- Create profiles table
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role user_role NOT NULL DEFAULT 'client',
  email TEXT NOT NULL UNIQUE,
  company_name TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Create indexes for common queries
CREATE INDEX idx_profiles_role ON profiles(role);
CREATE INDEX idx_profiles_email ON profiles(email);
CREATE INDEX idx_profiles_is_active ON profiles(is_active);
CREATE INDEX idx_profiles_company ON profiles(company_name) WHERE company_name IS NOT NULL;

-- Enable Row Level Security
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- Add trigger to auto-update updated_at
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Add comments for documentation
COMMENT ON TABLE profiles IS 'User profiles extending auth.users with role-based access control';
COMMENT ON COLUMN profiles.id IS 'References auth.users.id (one-to-one relationship)';
COMMENT ON COLUMN profiles.role IS 'User role: client, admin, or developer';
COMMENT ON COLUMN profiles.email IS 'User email (denormalized from auth.users for convenience)';
COMMENT ON COLUMN profiles.company_name IS 'Company name for client users';
COMMENT ON COLUMN profiles.is_active IS 'Soft delete flag (false = deactivated)';
