-- The photo to show when a color is picked: one of the product's own images.
alter table public.product_variants add column image text;

-- Link the two sample products to their drawn mockups (first photo = first color, and so on).
update public.product_variants v
set image = case v.color when 'Blue' then p.images[1] when 'Cream' then p.images[2]
                         when 'White' then p.images[1] when 'Black' then p.images[2] end
from public.products p
where p.id = v.product_id and p.slug in ('club-tee', 'club-mug');
