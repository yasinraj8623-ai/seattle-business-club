-- Club members, added and managed by admins. Separate from login accounts (profiles),
-- so someone can be a member without having signed up on the website.

create table public.members (
  id uuid primary key default gen_random_uuid(),
  member_number integer generated always as identity unique,
  application_id uuid unique references public.applications (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  -- person
  full_name text not null,
  email text not null unique,
  phone text,
  photo text,
  city text,
  bio text,

  -- business
  job_title text,
  company text,
  industry text,
  website text,
  linkedin text,
  instagram text,

  -- networking
  offering text,    -- what they can help others with
  looking_for text, -- who or what they want to meet

  -- membership
  tier text not null default 'standard' check (tier in ('standard', 'premium', 'founding')),
  status text not null default 'active' check (status in ('active', 'paused', 'expired')),
  joined_on date not null default current_date,
  renews_on date,
  notes text -- admin only
);

create index members_status_idx on public.members (status);

create trigger members_updated_at before update on public.members
  for each row execute function public.set_updated_at();

alter table public.members enable row level security;
revoke all on public.members from anon, authenticated;
grant select, insert, update, delete on public.members to authenticated;
grant all on public.members to service_role;

create policy "admin manages members" on public.members for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
