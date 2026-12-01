-- Step 1: move applications, events and blogs to Supabase, with auth roles and storage.

-- ---------- users ----------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  full_name text,
  role text not null default 'customer' check (role in ('customer', 'admin')),
  created_at timestamptz not null default now()
);

create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, new.raw_user_meta_data ->> 'full_name');
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Users created before this migration ran.
insert into public.profiles (id, email)
select id, email from auth.users
on conflict (id) do nothing;

-- security definer: policies can check the role without recursing into profiles' own RLS
create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'admin')
$$;

create function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- ---------- content ----------
create type public.application_status as enum ('pending', 'approved', 'rejected');

create table public.applications (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  -- Seattle calendar day, for the admin date filters
  applied_on date generated always as ((created_at at time zone 'America/Los_Angeles')::date) stored,

  first_name text not null,
  last_name text not null,
  email text not null unique,
  phone text not null,
  age integer not null,
  city text,
  profession text,
  linkedin text not null,
  instagram text,
  website text,
  source text not null,
  passion text not null,
  one_message text not null,
  why_join text not null,
  introduction text,
  referral_code text,

  status public.application_status not null default 'pending',
  reviewed_at timestamptz,
  notes text
);

create table public.events (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  title text not null,
  date date not null,
  start_time time not null,
  end_time time not null,
  location text not null,
  image text not null,
  badge text not null default 'limited_seats' check (badge in ('limited_seats', 'members_free', 'open')),
  href text,
  published boolean not null default true
);

create table public.blogs (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  slug text not null unique,
  title text not null,
  excerpt text not null,
  cover_image text not null,
  author_name text not null,
  published_at date not null,
  read_time integer not null,
  published boolean not null default false,
  content_json jsonb not null,
  content_html text not null
);

create trigger events_updated_at before update on public.events
  for each row execute function public.set_updated_at();
create trigger blogs_updated_at before update on public.blogs
  for each row execute function public.set_updated_at();

-- ---------- access ----------
alter table public.profiles enable row level security;
alter table public.applications enable row level security;
alter table public.events enable row level security;
alter table public.blogs enable row level security;

grant usage on schema public to anon, authenticated, service_role;
revoke all on public.profiles, public.applications, public.events, public.blogs from anon, authenticated;

grant select on public.events, public.blogs to anon;
grant select, insert, update, delete on public.events, public.blogs, public.applications to authenticated;
-- only full_name is editable by users, so nobody can make themselves admin
grant select, update (full_name) on public.profiles to authenticated;
grant all on public.profiles, public.applications, public.events, public.blogs to service_role;

create policy "own profile or admin" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or public.is_admin());
create policy "update own profile" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- The join form inserts from the server with the secret key, so there is no public insert policy.
create policy "admin manages applications" on public.applications for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Anonymous visitors only get the "published" policies, so they never call is_admin().
create policy "published events are public" on public.events for select to anon, authenticated
  using (published);
create policy "admin manages events" on public.events for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "published blogs are public" on public.blogs for select to anon, authenticated
  using (published);
create policy "admin manages blogs" on public.blogs for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- ---------- storage ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 8388608,
        array['image/jpeg', 'image/png', 'image/webp', 'image/gif', 'image/avif'])
on conflict (id) do nothing;

create policy "admin reads media" on storage.objects for select to authenticated
  using (bucket_id = 'media' and public.is_admin());
create policy "admin uploads media" on storage.objects for insert to authenticated
  with check (bucket_id = 'media' and public.is_admin());
create policy "admin updates media" on storage.objects for update to authenticated
  using (bucket_id = 'media' and public.is_admin());
create policy "admin deletes media" on storage.objects for delete to authenticated
  using (bucket_id = 'media' and public.is_admin());
