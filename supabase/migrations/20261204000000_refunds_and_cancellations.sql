-- Refunds (full or partial), customer cancellation requests, and returning stock once.

alter table public.orders drop constraint if exists orders_status_check;
alter table public.orders add constraint orders_status_check
  check (status in ('pending', 'paid', 'fulfilled', 'partially_refunded', 'refunded', 'cancelled'));

alter table public.orders
  add column refunded_cents integer not null default 0 check (refunded_cents >= 0),
  add column fulfilled_at timestamptz,          -- kept when a shipped order is later refunded
  add column restocked boolean not null default false, -- stock already returned, never twice
  add column cancel_requested_at timestamptz,   -- a customer asked to cancel a paid order
  add column cancel_reason text;

update public.orders set fulfilled_at = coalesce(paid_at, created_at) where status = 'fulfilled';

-- The refunded total as Stripe reports it (it adds up all refunds, and drops if one fails).
create function public.record_refund(p_order uuid, p_refunded integer) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.orders
  set refunded_cents = least(greatest(p_refunded, 0), total_cents),
      status = case
        when p_refunded >= total_cents then 'refunded'
        when p_refunded > 0 then 'partially_refunded'
        when fulfilled_at is not null then 'fulfilled'
        else 'paid'
      end,
      cancel_requested_at = case when p_refunded >= total_cents then null else cancel_requested_at end
  where id = p_order and status in ('paid', 'fulfilled', 'partially_refunded', 'refunded');
end $$;

-- Puts an order's items back in stock, at most once per order.
create function public.restock_order(p_order uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.orders set restocked = true where id = p_order and not restocked;
  if found then
    update public.product_variants pv set stock = pv.stock + i.quantity
    from public.order_items i
    where i.order_id = p_order and i.variant_id = pv.id;
  end if;
end $$;

-- An unpaid order's stock is returned by cancel_order; mark it so restock_order can't repeat it.
create or replace function public.cancel_order(p_order uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.orders set status = 'cancelled', restocked = true
  where id = p_order and status = 'pending';
  if found then
    update public.product_variants pv set stock = pv.stock + i.quantity
    from public.order_items i
    where i.order_id = p_order and i.variant_id = pv.id;
  end if;
end $$;

revoke execute on function public.record_refund(uuid, integer) from public, anon, authenticated;
revoke execute on function public.restock_order(uuid) from public, anon, authenticated;
revoke execute on function public.cancel_order(uuid) from public, anon, authenticated;
grant execute on function public.record_refund(uuid, integer) to service_role;
grant execute on function public.restock_order(uuid) to service_role;
grant execute on function public.cancel_order(uuid) to service_role;
