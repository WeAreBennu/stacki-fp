-- Allow a VIEW audit action, for PDF export downloads of submissions
-- (issue #11). audit_log stays append-only; this only widens the action
-- check constraint added in 20260915000002_create_audit_log_table.sql.

ALTER TABLE audit_log DROP CONSTRAINT audit_log_action_check;

ALTER TABLE audit_log
  ADD CONSTRAINT audit_log_action_check
  CHECK (action IN ('INSERT', 'UPDATE', 'DELETE', 'VIEW'));

COMMENT ON COLUMN audit_log.action IS 'Type of action: INSERT, UPDATE, DELETE, or VIEW';
