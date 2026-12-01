-- Stock keeping unit per variant, copied onto order lines so old orders keep it.
alter table public.product_variants add column sku text;
-- Optional, but never shared by two variants (several empty ones are fine).
create unique index product_variants_sku_key on public.product_variants (sku);

alter table public.order_items add column sku text;

create function public.set_order_item_sku() returns trigger
language plpgsql set search_path = '' as $$
begin
  select v.sku into new.sku from public.product_variants v where v.id = new.variant_id;
  return new;
end $$;

create trigger order_items_sku before insert on public.order_items
  for each row execute function public.set_order_item_sku();
