-- Product attributes: a product type, spec values, the main option's name and priced add-ons
-- (for now a Frame whose price depends on the size). Additive only: new nullable or defaulted
-- columns, no data rewritten. Table-level grants in 20261127000700 already cover new columns.

alter table public.products add column if not exists product_type text;
alter table public.products add column if not exists specs jsonb not null default '{}'::jsonb;
alter table public.products add column if not exists option_label text;
alter table public.products add column if not exists addons jsonb not null default '[]'::jsonb;
alter table public.order_items add column if not exists addons jsonb;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'products_product_type_check') then
    alter table public.products add constraint products_product_type_check
      check (product_type is null or product_type in
        ('bedding','wall_art','wall_clock','mirror','furniture','lighting','decor')) not valid;
  end if;
end $$;
