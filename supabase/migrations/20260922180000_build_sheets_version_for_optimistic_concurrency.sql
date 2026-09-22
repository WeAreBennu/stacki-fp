-- Optimistic concurrency control for submission edits (issue #10)
--
-- updateSubmission() previously did a blind overwrite with no way to
-- detect that someone else had already changed the row - two admins
-- editing the same submission concurrently would silently clobber each
-- other's changes with no warning. Adds a version counter that must be
-- passed back and matched on every update; a mismatch means someone else
-- edited it first.
ALTER TABLE build_sheets ADD COLUMN version INTEGER NOT NULL DEFAULT 1;

COMMENT ON COLUMN build_sheets.version IS 'Optimistic concurrency token - incremented on every update; a PATCH must supply the version it read to succeed';
