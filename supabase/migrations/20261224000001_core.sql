-- EduMate core schema.
--
-- The browser talks to this database directly with a public key, so every rule
-- that matters is enforced here and not only in the web app.

create extension if not exists pg_trgm with schema extensions;

create schema private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

-- Start from nothing, then grant exactly what the app needs further down.
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;
alter default privileges in schema private revoke execute on functions from public;

-- ---------------------------------------------------------------------------
-- Who may have an account
-- ---------------------------------------------------------------------------

-- The only place the FCCU email domain is configured. To change it, edit this row.
create table private.allowed_email_domains (
  domain text primary key check (domain = lower(domain) and domain !~ '@')
);
insert into private.allowed_email_domains (domain) values ('formanite.fccollege.edu.pk');

-- Shown on the sign-in page, so it is readable before signing in.
create function public.signup_email_domains() returns text[]
language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(domain order by domain), '{}') from private.allowed_email_domains
$$;
grant execute on function public.signup_email_domains() to anon, authenticated;

create function private.guard_auth_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (
    select 1 from private.allowed_email_domains
    where domain = lower(substring(new.email from '@([^@]+)$'))
  ) then
    raise exception 'Only FCCU email addresses can use EduMate' using errcode = '42501';
  end if;
  -- Sign-in is by emailed code only. Dropping passwords stops someone from
  -- registering a classmate's address with a password of their own and waiting
  -- for the classmate to confirm it.
  new.encrypted_password := '';
  return new;
end $$;

create trigger guard_auth_user
  before insert or update of email, encrypted_password on auth.users
  for each row execute function private.guard_auth_user();

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------

create type public.user_role as enum ('student', 'admin');
create type public.note_type as enum ('notes', 'slides', 'summary', 'past_paper');
create type public.report_reason as enum ('wrong_course', 'poor_quality', 'copyright', 'exam_leak', 'offensive', 'other');
create type public.report_status as enum ('open', 'dismissed', 'removed');

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  -- FCCU emails contain the roll number, so a name may not look like either one.
  display_name text not null check (
    display_name = btrim(display_name)
    and char_length(display_name) between 2 and 50
    and display_name !~ '@|[0-9]{4,}'
  ),
  major text not null check (char_length(major) between 2 and 80),
  class_year text not null check (class_year in ('Freshman', 'Sophomore', 'Junior', 'Senior', 'Graduate')),
  role public.user_role not null default 'student',
  suspended_at timestamptz,
  accepted_terms_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table public.departments (
  code text primary key check (code ~ '^[A-Z]{2,6}$'),
  name text not null
);

create table public.courses (
  id bigint generated always as identity primary key,
  code text not null unique check (code ~ '^[A-Z]{2,6} [0-9]{3}[A-Z]?$'),
  title text not null,
  credit_hours text not null default '',
  department_code text not null references public.departments (code),
  -- Other codes for the same course, so that both departments share one set of notes.
  cross_listed text[] not null default '{}'
);
create index on public.courses (department_code);
create index on public.courses using gin (cross_listed);

create table public.notes (
  id uuid primary key default gen_random_uuid(),
  course_id bigint not null references public.courses (id),
  uploader_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  title text not null check (title = btrim(title) and char_length(title) between 3 and 120),
  description text not null default '' check (char_length(description) <= 1000),
  type public.note_type not null,
  instructor text not null default '' check (char_length(instructor) <= 80),
  term text not null default '' check (term = '' or term ~ '^(Spring|Summer|Fall|Winter) 20[0-9]{2}$'),
  tags text[] not null default '{}' check (
    cardinality(tags) <= 8 and char_length(array_to_string(tags, '')) <= 240
  ),
  file_path text not null unique,
  file_name text not null check (
    char_length(file_name) between 5 and 160
    and file_name ~* '\.(pdf|docx|pptx|jpe?g|png)$'
    and file_name !~ '[/\\[:cntrl:]]'
  ),
  file_size bigint not null default 0, -- always overwritten by before_note_insert
  download_count integer not null default 0,
  rating_count integer not null default 0,
  rating_sum integer not null default 0,
  rating_avg numeric(3, 2) generated always as (
    case when rating_count = 0 then 0 else rating_sum::numeric / rating_count end
  ) stored,
  search_text text not null default '',
  hidden_at timestamptz,
  created_at timestamptz not null default now()
);
create index on public.notes (course_id, created_at desc);
create index on public.notes (uploader_id, created_at desc);
create index on public.notes (created_at desc);
create index on public.notes using gin (search_text extensions.gin_trgm_ops);

create table public.ratings (
  note_id uuid not null references public.notes (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  stars smallint not null check (stars between 1 and 5),
  created_at timestamptz not null default now(),
  primary key (note_id, user_id)
);
create index on public.ratings (user_id);

-- One row per student per note, so download counts cannot be inflated.
create table private.downloads (
  note_id uuid not null references public.notes (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (note_id, user_id)
);
create index on private.downloads (user_id);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  note_id uuid not null references public.notes (id) on delete cascade,
  reporter_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  reason public.report_reason not null,
  details text not null default '' check (char_length(details) <= 1000),
  status public.report_status not null default 'open',
  resolved_by uuid references public.profiles (id) on delete set null,
  resolved_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index one_open_report_per_student on public.reports (note_id, reporter_id) where status = 'open';
create index on public.reports (reporter_id);
create index on public.reports (resolved_by);

-- ---------------------------------------------------------------------------
-- Helpers used by the access rules
-- ---------------------------------------------------------------------------

-- A member has a verified FCCU email, a finished profile, and is not suspended.
create function private.is_member() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles where id = (select auth.uid()) and suspended_at is null
  )
$$;

create function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and suspended_at is null and role = 'admin'
  )
$$;

create function private.is_published_file(path text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.notes where file_path = path)
$$;

-- Files uploaded today that never became a note. Caps wasted storage.
create function private.unpublished_uploads_today() returns bigint
language sql stable security definer set search_path = '' as $$
  select count(*) from storage.objects o
  where o.bucket_id = 'notes'
    and o.owner_id = (select auth.uid())::text
    and o.created_at > now() - interval '1 day'
    and not exists (select 1 from public.notes n where n.file_path = o.name)
$$;

grant execute on function
  private.is_member(), private.is_admin(),
  private.is_published_file(text), private.unpublished_uploads_today()
to authenticated;

-- ---------------------------------------------------------------------------
-- Triggers
-- ---------------------------------------------------------------------------

create function private.note_search_text(n public.notes) returns text
language sql stable security definer set search_path = '' as $$
  select lower(concat_ws(' ', n.title, n.description, array_to_string(n.tags, ' '), n.instructor, n.term,
    c.code, replace(c.code, ' ', ''), c.title,
    array_to_string(c.cross_listed, ' '), replace(array_to_string(c.cross_listed, ' '), ' ', '')))
  from public.courses c where c.id = n.course_id
$$;

create function private.before_note_insert() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  stored_size bigint;
begin
  -- The size comes from storage, and the file must be the student's own upload.
  select (o.metadata ->> 'size')::bigint into stored_size
  from storage.objects o
  where o.bucket_id = 'notes' and o.name = new.file_path and o.owner_id = new.uploader_id::text;
  if stored_size is null then
    raise exception 'Upload the file before publishing the note' using errcode = '23514';
  end if;
  if lower(substring(new.file_name from '\.([^.]+)$')) <> lower(substring(new.file_path from '\.([^.]+)$')) then
    raise exception 'The file name does not match the uploaded file' using errcode = '23514';
  end if;
  if (select count(*) from public.notes
      where uploader_id = new.uploader_id and created_at > now() - interval '1 day') >= 30 then
    raise exception 'Daily upload limit reached' using errcode = '53400';
  end if;
  new.file_size := stored_size;
  new.search_text := private.note_search_text(new);
  return new;
end $$;
create trigger before_note_insert before insert on public.notes
  for each row execute function private.before_note_insert();

create function private.after_course_update() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.notes n set search_text = private.note_search_text(n) where n.course_id = new.id;
  return null;
end $$;
create trigger after_course_update after update of code, title, cross_listed on public.courses
  for each row execute function private.after_course_update();

create function private.after_rating_change() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.notes set
    rating_count = rating_count
      + (case when tg_op = 'INSERT' then 1 when tg_op = 'DELETE' then -1 else 0 end),
    rating_sum = rating_sum
      + (case when tg_op = 'DELETE' then 0 else new.stars end)
      - (case when tg_op = 'INSERT' then 0 else old.stars end)
  where id = (case when tg_op = 'DELETE' then old.note_id else new.note_id end);
  return null;
end $$;
create trigger after_rating_change after insert or update of stars or delete on public.ratings
  for each row execute function private.after_rating_change();

-- ---------------------------------------------------------------------------
-- Row level security
-- ---------------------------------------------------------------------------

alter table private.allowed_email_domains enable row level security;
alter table private.downloads enable row level security;
alter table public.profiles enable row level security;
alter table public.departments enable row level security;
alter table public.courses enable row level security;
alter table public.notes enable row level security;
alter table public.ratings enable row level security;
alter table public.reports enable row level security;

revoke all on all tables in schema public from anon, authenticated;

grant select (id, display_name, major, class_year, role, created_at),
      update (display_name, major, class_year) on public.profiles to authenticated;
create policy "members see profiles" on public.profiles for select to authenticated
  using ((select private.is_member()));
create policy "members edit their own profile" on public.profiles for update to authenticated
  using (id = (select auth.uid()) and (select private.is_member()))
  with check (id = (select auth.uid()));

grant select on public.departments, public.courses to authenticated;
create policy "members see departments" on public.departments for select to authenticated
  using ((select private.is_member()));
create policy "members see courses" on public.courses for select to authenticated
  using ((select private.is_member()));

grant select, delete on public.notes to authenticated;
grant insert (course_id, title, description, type, instructor, term, tags, file_path, file_name)
  on public.notes to authenticated;
create policy "members see visible notes" on public.notes for select to authenticated
  using ((select private.is_member())
    and (hidden_at is null or uploader_id = (select auth.uid()) or (select private.is_admin())));
create policy "members publish their own notes" on public.notes for insert to authenticated
  with check ((select private.is_member()) and uploader_id = (select auth.uid()));
create policy "members delete their own notes" on public.notes for delete to authenticated
  using ((select private.is_member()) and uploader_id = (select auth.uid()));

-- Students can read back only their own stars. Everyone else sees the average.
grant select on public.ratings to authenticated;
create policy "members see their own ratings" on public.ratings for select to authenticated
  using ((select private.is_member()) and user_id = (select auth.uid()));

grant select on public.reports to authenticated;
grant insert (note_id, reason, details) on public.reports to authenticated;
create policy "members see their own reports, admins see all" on public.reports for select to authenticated
  using ((select private.is_admin())
    or ((select private.is_member()) and reporter_id = (select auth.uid())));
create policy "members report other students' notes" on public.reports for insert to authenticated
  with check ((select private.is_member())
    and reporter_id = (select auth.uid())
    and exists (
      select 1 from public.notes n
      where n.id = note_id and n.hidden_at is null and n.uploader_id <> (select auth.uid())
    ));

-- ---------------------------------------------------------------------------
-- Actions that need more than a plain insert or update
-- ---------------------------------------------------------------------------

-- The signed-in student's own account. Returns no row until the profile exists.
create function public.my_account()
returns table (id uuid, display_name text, major text, class_year text, role public.user_role, suspended boolean)
language sql stable security definer set search_path = '' as $$
  select p.id, p.display_name, p.major, p.class_year, p.role, p.suspended_at is not null
  from public.profiles p where p.id = (select auth.uid())
$$;

create function public.create_profile(display_name text, major text, class_year text, accept_terms boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null then
    raise exception 'Not signed in' using errcode = '42501';
  end if;
  if accept_terms is not true then
    raise exception 'The terms must be accepted' using errcode = '23514';
  end if;
  insert into public.profiles (id, display_name, major, class_year)
  values ((select auth.uid()), btrim(create_profile.display_name), btrim(create_profile.major), create_profile.class_year);
end $$;

create function public.rate_note(note_id uuid, stars integer)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_member() or not exists (
    select 1 from public.notes n
    where n.id = rate_note.note_id and n.hidden_at is null and n.uploader_id <> (select auth.uid())
  ) then
    raise exception 'You cannot rate this note' using errcode = '42501';
  end if;
  insert into public.ratings as r (note_id, user_id, stars)
  values (rate_note.note_id, (select auth.uid()), rate_note.stars)
  on conflict on constraint ratings_pkey do update set stars = excluded.stars;
end $$;

create function public.record_download(note_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_member() or not exists (
    select 1 from public.notes n
    where n.id = record_download.note_id and n.hidden_at is null and n.uploader_id <> (select auth.uid())
  ) then
    return;
  end if;
  insert into private.downloads (note_id, user_id)
  values (record_download.note_id, (select auth.uid()))
  on conflict do nothing;
  if found then
    update public.notes n set download_count = n.download_count + 1 where n.id = record_download.note_id;
  end if;
end $$;

-- Closes every open report on a note, and hides the note if asked to.
create function public.resolve_reports(note_id uuid, remove_note boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then
    raise exception 'Admins only' using errcode = '42501';
  end if;
  update public.reports r set
    status = case when remove_note then 'removed' else 'dismissed' end::public.report_status,
    resolved_by = (select auth.uid()), resolved_at = now()
  where r.note_id = resolve_reports.note_id and r.status = 'open';
  if remove_note then
    update public.notes n set hidden_at = now() where n.id = resolve_reports.note_id and n.hidden_at is null;
  end if;
end $$;

create function public.restore_note(note_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not private.is_admin() then
    raise exception 'Admins only' using errcode = '42501';
  end if;
  update public.notes n set hidden_at = null where n.id = restore_note.note_id;
end $$;

grant execute on function
  public.my_account(), public.create_profile(text, text, text, boolean),
  public.rate_note(uuid, integer), public.record_download(uuid),
  public.resolve_reports(uuid, boolean), public.restore_note(uuid)
to authenticated;

-- ---------------------------------------------------------------------------
-- File storage
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('notes', 'notes', false, 50 * 1024 * 1024, array[
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'image/jpeg',
  'image/png'
]);

-- Files live at <student id>/<random id>.<extension>.
create policy "members upload to their own folder" on storage.objects for insert to authenticated
  with check (
    bucket_id = 'notes'
    and (select private.is_member())
    and name ~ ('^' || (select auth.uid())::text || '/[0-9a-f-]{36}\.(pdf|docx|pptx|jpg|jpeg|png)$')
    and (select private.unpublished_uploads_today()) < 10
  );
-- The inner query follows the notes rules above, so a hidden note hides its file.
create policy "members read files of notes they can see" on storage.objects for select to authenticated
  using (
    bucket_id = 'notes'
    and (select private.is_member())
    and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or exists (select 1 from public.notes n where n.file_path = objects.name)
    )
  );
-- A published file cannot be deleted and swapped for another. Delete the note first.
create policy "members delete their own unpublished files" on storage.objects for delete to authenticated
  using (
    bucket_id = 'notes'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and not private.is_published_file(name)
  );
