-- Storage bucket + RLS for file-upload form fields
--
-- The 'file' field type has existed in the form builder and fill-out
-- renderer for a while, but nothing ever created the storage bucket it
-- needs or the policies to gate access to it - uploads had nowhere to go.
-- Files are stored under <user_id>/<form_id>/<field_id>/<filename>, so the
-- (storage.foldername(name))[1] = auth.uid()::text check below scopes each
-- user to their own folder, matching the example in LOCAL_DEVELOPMENT.md.
--
-- No explicit "public" column: on a fresh volume this runs before the
-- storage-api container has applied its own migrations, and "public" is
-- added by one of those (default false, which is what this bucket needs).
-- Naming it here aborts DB init on a clean `docker compose up`.
insert into storage.buckets (id, name)
values ('build-sheets', 'build-sheets')
on conflict (id) do nothing;

create policy "Users can upload to their own build-sheets folder"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'build-sheets'
  and (storage.foldername(name))[1] = auth.uid()::text
);

create policy "Users can read their own build-sheets files"
on storage.objects for select
to authenticated
using (
  bucket_id = 'build-sheets'
  and (storage.foldername(name))[1] = auth.uid()::text
);

create policy "Users can remove their own build-sheets files"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'build-sheets'
  and (storage.foldername(name))[1] = auth.uid()::text
);

-- Admin/developer need to review files attached to any customer's
-- submission, not just their own.
create policy "Admins and developers can read all build-sheets files"
on storage.objects for select
to authenticated
using (
  bucket_id = 'build-sheets'
  and get_user_role(auth.uid()) in ('admin', 'developer')
);
