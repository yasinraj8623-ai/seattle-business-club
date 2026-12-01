-- Events get their own detail page, so the external link (href) goes away.

alter table public.events
  add column slug text unique,
  add column summary text not null default '',
  add column content_json jsonb,
  add column content_html text not null default '',
  add column address text,
  add column price_cents integer check (price_cents >= 0), -- null = not stated, 0 = free
  add column capacity integer check (capacity > 0),
  add column organizer text,
  drop column href;

-- A slug from the title plus part of the id, whenever none is given (e.g. rows copied from Neon).
create function public.set_event_slug() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.slug is null or new.slug = '' then
    new.slug = concat_ws('-',
      nullif(trim(both '-' from regexp_replace(lower(left(new.title, 60)), '[^a-z0-9]+', '-', 'g')), ''),
      left(new.id::text, 6));
  end if;
  return new;
end $$;

create trigger events_slug before insert or update on public.events
  for each row execute function public.set_event_slug();

update public.events set slug = null; -- fills the slug of any existing row
alter table public.events alter column slug set not null;
