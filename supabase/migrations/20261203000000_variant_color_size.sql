-- Variants get a separate color and size. Both empty means the product has a single variant.
alter table public.product_variants
  add column color text,
  add column size text;

-- "name" stays as the label copied onto orders, now built from color and size ('' for a single variant).
create function public.set_variant_name() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.color = nullif(trim(new.color), '');
  new.size = nullif(trim(new.size), '');
  new.name = concat_ws(' / ', new.color, new.size);
  return new;
end $$;

-- Existing options were sizes ("S", "M", ...); "One size" becomes a plain single variant.
update public.product_variants set size = nullif(name, 'One size');

create trigger product_variants_name before insert or update on public.product_variants
  for each row execute function public.set_variant_name();

update public.product_variants set name = name; -- apply the new labels
