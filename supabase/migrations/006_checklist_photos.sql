-- Run this once in the Supabase SQL editor to switch on checklist photos (the "clean cafe" photos staff take
-- at opening and closing on /dashboard/checklist). Used by lib/checklist-photos.ts.
-- Until this is run, the checklist still works; the photo boxes just show an error when used.

-- Private storage for the photo files. "public = false": a photo can only be opened through a short-lived
-- link the server makes for a logged-in staff member. Max 5 MB per file, pictures only.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('checklist-photos', 'checklist-photos', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

-- One row per photo: which branch, which day, which part of the checklist, and who took it.
create table if not exists checklist_photos (
  id uuid primary key default gen_random_uuid(),
  branch_id text not null,
  checklist_date date not null,
  section text not null check (section in ('opening', 'closing')),
  -- Where the file is in the "checklist-photos" bucket, e.g. "kwamashu/2026-12-04/opening/<id>.jpg".
  storage_path text not null unique,
  taken_by_name text not null,
  taken_by_account_id uuid references staff_accounts (id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists checklist_photos_day_idx on checklist_photos (branch_id, checklist_date, section);

-- RLS on, no policies: only the service role key (used server-side) can read/write.
alter table checklist_photos enable row level security;
