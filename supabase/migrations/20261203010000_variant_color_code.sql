-- Hex code for the swatch shown in the shop. The color's name is still what orders and emails show.
alter table public.product_variants
  add column color_code text check (color_code ~ '^#[0-9a-fA-F]{6}$');
