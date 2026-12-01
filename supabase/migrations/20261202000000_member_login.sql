-- Links a member to their login account. Members are invited by the club; there is no public sign-up.
-- The unique constraint also indexes the column.
alter table public.members
  add column user_id uuid unique references auth.users (id) on delete set null;
