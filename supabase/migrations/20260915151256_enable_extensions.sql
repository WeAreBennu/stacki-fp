-- Enable required PostgreSQL extensions
-- Part of Milestone 2: Admin & Permissions

-- Enable pgcrypto for password hashing
CREATE EXTENSION IF NOT EXISTS pgcrypto SCHEMA public;

-- Enable uuid-ossp for UUID generation
CREATE EXTENSION IF NOT EXISTS "uuid-ossp" SCHEMA public;

-- Add comments
COMMENT ON EXTENSION pgcrypto IS 'Cryptographic functions for password hashing';
COMMENT ON EXTENSION "uuid-ossp" IS 'UUID generation functions';
