-- Guest checkout: anyone can buy. Guests have no account, so each order gets a private link.

-- A guest's email arrives from Stripe once they pay.
alter table public.orders alter column email drop not null;

alter table public.orders
  add column access_token uuid not null default gen_random_uuid(), -- the secret in /orders/<token>
  add column checkout_key text,     -- the guest's browser, to replace their own earlier unpaid checkout
  add column client_ip_hash text;   -- hashed, only to limit how many unpaid checkouts one visitor holds

create unique index orders_access_token_key on public.orders (access_token);
create index orders_checkout_key_idx on public.orders (checkout_key) where status = 'pending';
create index orders_client_ip_hash_idx on public.orders (client_ip_hash, created_at) where status = 'pending';
