-- Shop: categories, products, variants, orders, payments.

-- ---------- categories (tree with a materialized path) ----------
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name varchar(255) not null,
  slug varchar(255) not null,
  parent_id uuid references public.categories (id) on delete restrict,
  path text not null, -- "/uuid-1/uuid-2/", filled by trigger
  depth integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- nulls not distinct: two root categories can't share a slug either
  constraint categories_parent_id_slug_key unique nulls not distinct (parent_id, slug)
);
-- text_pattern_ops lets "path like '/uuid-1/%'" use the index
create index categories_path_idx on public.categories (path text_pattern_ops);
create index categories_parent_id_idx on public.categories (parent_id);

create function public.set_category_path() returns trigger
language plpgsql set search_path = '' as $$
declare
  parent record;
begin
  if new.parent_id is null then
    new.path = '/' || new.id || '/';
    new.depth = 0;
  else
    select c.path, c.depth into parent from public.categories c where c.id = new.parent_id;
    if position('/' || new.id || '/' in parent.path) > 0 then
      raise exception 'CATEGORY_CYCLE';
    end if;
    new.path = parent.path || new.id || '/';
    new.depth = parent.depth + 1;
  end if;
  return new;
end $$;

create function public.move_category_children() returns trigger
language plpgsql set search_path = '' as $$
begin
  update public.categories
  set path = new.path || substr(path, length(old.path) + 1),
      depth = depth + new.depth - old.depth
  where path like old.path || '%' and id <> new.id;
  return null;
end $$;

create trigger categories_path before insert or update of parent_id on public.categories
  for each row execute function public.set_category_path();
create trigger categories_children after update of parent_id on public.categories
  for each row when (old.path is distinct from new.path) execute function public.move_category_children();
create trigger categories_updated_at before update on public.categories
  for each row execute function public.set_updated_at();

-- ---------- products ----------
create table public.products (
  id uuid primary key default gen_random_uuid(),
  category_id uuid references public.categories (id) on delete restrict,
  name text not null,
  slug text not null unique,
  description text not null default '',
  images text[] not null default '{}', -- first one is the cover
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index products_category_id_idx on public.products (category_id);
create trigger products_updated_at before update on public.products
  for each row execute function public.set_updated_at();

create table public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id) on delete cascade,
  name text not null, -- "S", "M", "One size" ...
  price_cents integer not null check (price_cents >= 50), -- Stripe's minimum charge
  stock integer not null default 0 check (stock >= 0),
  position integer not null default 0,
  unique (product_id, name)
);

-- ---------- orders ----------
create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number integer generated always as identity unique,
  user_id uuid references auth.users (id) on delete set null,
  email text not null,
  status text not null default 'pending' check (status in ('pending', 'paid', 'fulfilled', 'cancelled')),
  subtotal_cents integer not null default 0,
  shipping_cents integer not null default 0,
  tax_cents integer not null default 0,
  total_cents integer not null default 0,
  shipping_name text,
  shipping_address jsonb,
  stripe_session_id text unique,
  created_at timestamptz not null default now(),
  paid_at timestamptz
);
create index orders_user_id_idx on public.orders (user_id);

create table public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  variant_id uuid references public.product_variants (id) on delete set null,
  product_name text not null, -- copied, so later edits don't change old orders
  variant_name text not null,
  unit_price_cents integer not null,
  quantity integer not null check (quantity > 0)
);
create index order_items_order_id_idx on public.order_items (order_id);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders (id) on delete cascade,
  stripe_payment_intent text not null unique,
  amount_cents integer not null,
  created_at timestamptz not null default now()
);

-- Prices come from the database, never from the browser. Stock is reserved here, in one transaction.
create function public.create_order(p_user uuid, p_email text, p_items jsonb, p_shipping integer)
returns uuid language plpgsql security definer set search_path = '' as $$
declare
  v_order uuid;
  v_subtotal integer := 0;
  v_item record;
  v_line record;
begin
  insert into public.orders (user_id, email) values (p_user, p_email) returning id into v_order;

  for v_item in
    select (e ->> 'variantId')::uuid as variant_id, sum((e ->> 'quantity')::integer)::integer as qty
    from jsonb_array_elements(p_items) e
    group by 1 order by 1
  loop
    if v_item.qty < 1 or v_item.qty > 20 then
      raise exception 'BAD_QUANTITY';
    end if;

    update public.product_variants pv set stock = pv.stock - v_item.qty
    from public.products p
    where pv.id = v_item.variant_id and p.id = pv.product_id and p.published and pv.stock >= v_item.qty
    returning pv.price_cents, pv.name as variant_name, p.name as product_name into v_line;
    if not found then
      raise exception 'OUT_OF_STOCK';
    end if;

    insert into public.order_items (order_id, variant_id, product_name, variant_name, unit_price_cents, quantity)
    values (v_order, v_item.variant_id, v_line.product_name, v_line.variant_name, v_line.price_cents, v_item.qty);
    v_subtotal := v_subtotal + v_line.price_cents * v_item.qty;
  end loop;

  if v_subtotal = 0 then
    raise exception 'EMPTY_ORDER';
  end if;

  update public.orders
  set subtotal_cents = v_subtotal, shipping_cents = p_shipping, total_cents = v_subtotal + p_shipping
  where id = v_order;
  return v_order;
end $$;

-- Safe to call twice: Stripe can deliver the same event more than once.
create function public.mark_order_paid(
  p_order uuid, p_payment_intent text, p_amount integer, p_tax integer, p_name text, p_address jsonb
) returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.orders
  set status = 'paid', paid_at = now(), tax_cents = p_tax, total_cents = p_amount,
      shipping_name = p_name, shipping_address = p_address
  where id = p_order and status = 'pending';

  insert into public.payments (order_id, stripe_payment_intent, amount_cents)
  values (p_order, p_payment_intent, p_amount)
  on conflict (stripe_payment_intent) do nothing;
end $$;

-- Only an unpaid order can be cancelled; its reserved stock goes back.
create function public.cancel_order(p_order uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.orders set status = 'cancelled' where id = p_order and status = 'pending';
  if found then
    update public.product_variants pv set stock = pv.stock + i.quantity
    from public.order_items i
    where i.order_id = p_order and i.variant_id = pv.id;
  end if;
end $$;

-- Order functions are for the server (secret key) only.
revoke execute on function public.create_order(uuid, text, jsonb, integer) from public, anon, authenticated;
revoke execute on function public.mark_order_paid(uuid, text, integer, integer, text, jsonb) from public, anon, authenticated;
revoke execute on function public.cancel_order(uuid) from public, anon, authenticated;
grant execute on function public.create_order(uuid, text, jsonb, integer) to service_role;
grant execute on function public.mark_order_paid(uuid, text, integer, integer, text, jsonb) to service_role;
grant execute on function public.cancel_order(uuid) to service_role;

-- ---------- access ----------
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_variants enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payments enable row level security;

revoke all on public.categories, public.products, public.product_variants,
  public.orders, public.order_items, public.payments from anon, authenticated;

grant select on public.categories, public.products, public.product_variants to anon;
grant select, insert, update, delete on public.categories, public.products, public.product_variants to authenticated;
grant select on public.orders, public.order_items, public.payments to authenticated;
grant update (status) on public.orders to authenticated;
grant all on public.categories, public.products, public.product_variants,
  public.orders, public.order_items, public.payments to service_role;

create policy "categories are public" on public.categories for select to anon, authenticated using (true);
create policy "admin manages categories" on public.categories for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "published products are public" on public.products for select to anon, authenticated
  using (published);
create policy "admin manages products" on public.products for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "variants of published products are public" on public.product_variants for select to anon, authenticated
  using (exists (select 1 from public.products p where p.id = product_id and p.published));
create policy "admin manages variants" on public.product_variants for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "own orders or admin" on public.orders for select to authenticated
  using (user_id = (select auth.uid()) or public.is_admin());
create policy "admin updates orders" on public.orders for update to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy "own order items or admin" on public.order_items for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id
                 and (o.user_id = (select auth.uid()) or public.is_admin())));
create policy "admin reads payments" on public.payments for select to authenticated
  using (public.is_admin());
