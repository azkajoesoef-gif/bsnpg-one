-- BSNPG ONE: operational Kegiatan, Laporan, and Dokumen schema.
-- Safe for both a fresh project and the legacy schema already used by BSNPG ONE.
-- Existing legacy rows are preserved. Rows without a verified created_by remain
-- inaccessible under owner-scoped RLS until their ownership is safely reconciled.

create table if not exists public.activities (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null,
  description text,
  category text not null default 'Umum',
  activity_date date,
  location text,
  status text not null default 'Direncanakan',
  summary text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.activities
  add column if not exists created_by uuid references auth.users(id) on delete cascade,
  add column if not exists category text default 'Umum',
  add column if not exists summary text,
  add column if not exists updated_at timestamptz default now();

alter table public.activities alter column created_by set default auth.uid();
alter table public.activities alter column category set default 'Umum';
alter table public.activities alter column status set default 'Direncanakan';
alter table public.activities alter column updated_at set default now();

create unique index if not exists activities_id_created_by_unique
  on public.activities (id, created_by);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null default auth.uid() references auth.users(id) on delete cascade,
  activity_id uuid,
  title text not null,
  category text not null default 'Umum',
  report_date date not null default current_date,
  status text not null default 'Draft',
  summary text,
  content text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.reports
  add column if not exists created_by uuid references auth.users(id) on delete cascade,
  add column if not exists activity_id uuid,
  add column if not exists category text default 'Umum',
  add column if not exists report_date date default current_date,
  add column if not exists status text default 'Draft',
  add column if not exists summary text,
  add column if not exists updated_at timestamptz default now();

alter table public.reports alter column created_by set default auth.uid();
alter table public.reports alter column category set default 'Umum';
alter table public.reports alter column report_date set default current_date;
alter table public.reports alter column status set default 'Draft';
alter table public.reports alter column updated_at set default now();

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'reports_activity_owner_fk'
      and conrelid = 'public.reports'::regclass
  ) then
    alter table public.reports
      add constraint reports_activity_owner_fk
      foreign key (activity_id, created_by)
      references public.activities (id, created_by)
      on delete set null (activity_id);
  end if;
end $$;

create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title text not null,
  category text not null default 'Dokumen',
  description text,
  file_name text not null,
  storage_path text not null unique,
  mime_type text,
  file_size bigint check (file_size >= 0),
  created_at timestamptz not null default now()
);

alter table public.documents
  add column if not exists created_by uuid references auth.users(id) on delete cascade,
  add column if not exists description text,
  add column if not exists file_name text,
  add column if not exists storage_path text,
  add column if not exists mime_type text,
  add column if not exists file_size bigint;

alter table public.documents alter column created_by set default auth.uid();
alter table public.documents alter column category set default 'Dokumen';

create unique index if not exists documents_storage_path_unique
  on public.documents (storage_path)
  where storage_path is not null;

-- Owner-scoped row security.
alter table public.activities enable row level security;
alter table public.reports enable row level security;
alter table public.documents enable row level security;

drop policy if exists "activities select own" on public.activities;
create policy "activities select own" on public.activities for select to authenticated
  using (created_by = auth.uid());
drop policy if exists "activities insert own" on public.activities;
create policy "activities insert own" on public.activities for insert to authenticated
  with check (created_by = auth.uid());
drop policy if exists "activities update own" on public.activities;
create policy "activities update own" on public.activities for update to authenticated
  using (created_by = auth.uid()) with check (created_by = auth.uid());
drop policy if exists "activities delete own" on public.activities;
create policy "activities delete own" on public.activities for delete to authenticated
  using (created_by = auth.uid());

drop policy if exists "reports select own" on public.reports;
create policy "reports select own" on public.reports for select to authenticated
  using (created_by = auth.uid());
drop policy if exists "reports insert own" on public.reports;
create policy "reports insert own" on public.reports for insert to authenticated
  with check (created_by = auth.uid());
drop policy if exists "reports update own" on public.reports;
create policy "reports update own" on public.reports for update to authenticated
  using (created_by = auth.uid()) with check (created_by = auth.uid());
drop policy if exists "reports delete own" on public.reports;
create policy "reports delete own" on public.reports for delete to authenticated
  using (created_by = auth.uid());

drop policy if exists "documents select own" on public.documents;
create policy "documents select own" on public.documents for select to authenticated
  using (created_by = auth.uid());
drop policy if exists "documents insert own" on public.documents;
create policy "documents insert own" on public.documents for insert to authenticated
  with check (created_by = auth.uid());
drop policy if exists "documents update own" on public.documents;
create policy "documents update own" on public.documents for update to authenticated
  using (created_by = auth.uid()) with check (created_by = auth.uid());
drop policy if exists "documents delete own" on public.documents;
create policy "documents delete own" on public.documents for delete to authenticated
  using (created_by = auth.uid());

-- Private document storage, limited to 20 MiB per object.
insert into storage.buckets (id, name, public, file_size_limit)
values ('bsnpg-documents', 'bsnpg-documents', false, 20971520)
on conflict (id) do update set public = false, file_size_limit = 20971520;

drop policy if exists "bsnpg storage read own" on storage.objects;
create policy "bsnpg storage read own" on storage.objects for select to authenticated
  using (bucket_id = 'bsnpg-documents' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "bsnpg storage upload own" on storage.objects;
create policy "bsnpg storage upload own" on storage.objects for insert to authenticated
  with check (bucket_id = 'bsnpg-documents' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "bsnpg storage update own" on storage.objects;
create policy "bsnpg storage update own" on storage.objects for update to authenticated
  using (bucket_id = 'bsnpg-documents' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'bsnpg-documents' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "bsnpg storage delete own" on storage.objects;
create policy "bsnpg storage delete own" on storage.objects for delete to authenticated
  using (bucket_id = 'bsnpg-documents' and (storage.foldername(name))[1] = auth.uid()::text);
