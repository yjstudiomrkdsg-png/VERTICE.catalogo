begin;

create table if not exists public.catalog_products (
  id text primary key,
  product jsonb not null check (jsonb_typeof(product) = 'object'),
  sort_order integer not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists public.catalog_admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.catalog_product_views (
  visitor_id uuid not null,
  product_id text not null references public.catalog_products (id) on delete cascade,
  viewed_on date not null default current_date,
  primary key (visitor_id, product_id, viewed_on)
);

create or replace function public.is_catalog_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1
    from public.catalog_admins
    where user_id = auth.uid()
  );
$function$;

create or replace function public.get_catalog_feed()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $function$
  select jsonb_build_object(
    'initialized', exists (select 1 from public.catalog_products),
    'products', coalesce(
      (
        select jsonb_agg(product order by sort_order)
        from public.catalog_products
        where coalesce((product ->> 'oculto')::boolean, false) = false
      ),
      '[]'::jsonb
    ),
    'viewCounts', coalesce(
      (
        select jsonb_object_agg(view_totals.product_id, view_totals.views)
        from (
          select views.product_id, count(*) as views
          from public.catalog_product_views as views
          join public.catalog_products as listed on listed.id = views.product_id
          where coalesce((listed.product ->> 'oculto')::boolean, false) = false
          group by views.product_id
        ) as view_totals
      ),
      '{}'::jsonb
    )
  );
$function$;

create or replace function public.record_catalog_product_view(p_product_id text, p_visitor_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if p_product_id is null or p_visitor_id is null then
    return;
  end if;

  if not exists (
    select 1
    from public.catalog_products
    where id = p_product_id
      and coalesce((product ->> 'oculto')::boolean, false) = false
  ) then
    return;
  end if;

  insert into public.catalog_product_views (visitor_id, product_id)
  values (p_visitor_id, p_product_id)
  on conflict (visitor_id, product_id, viewed_on) do nothing;
end;
$function$;

alter table public.catalog_products enable row level security;
alter table public.catalog_admins enable row level security;
alter table public.catalog_product_views enable row level security;

grant select on public.catalog_products to anon, authenticated;
grant insert, update, delete on public.catalog_products to authenticated;
grant select on public.catalog_admins to authenticated;
revoke all on public.catalog_product_views from anon, authenticated;
revoke all on function public.is_catalog_admin() from public;
revoke all on function public.get_catalog_feed() from public;
revoke all on function public.record_catalog_product_view(text, uuid) from public;
grant execute on function public.is_catalog_admin() to authenticated;
grant execute on function public.get_catalog_feed() to anon, authenticated;
grant execute on function public.record_catalog_product_view(text, uuid) to anon, authenticated;

drop policy if exists "catalog_products_public_read" on public.catalog_products;
create policy "catalog_products_public_read"
on public.catalog_products
for select
to anon, authenticated
using (coalesce((product ->> 'oculto')::boolean, false) = false);

drop policy if exists "catalog_products_admin_read" on public.catalog_products;
create policy "catalog_products_admin_read"
on public.catalog_products
for select
to authenticated
using (public.is_catalog_admin());

drop policy if exists "catalog_products_admin_insert" on public.catalog_products;
create policy "catalog_products_admin_insert"
on public.catalog_products
for insert
to authenticated
with check (public.is_catalog_admin());

drop policy if exists "catalog_products_admin_update" on public.catalog_products;
create policy "catalog_products_admin_update"
on public.catalog_products
for update
to authenticated
using (public.is_catalog_admin())
with check (public.is_catalog_admin());

drop policy if exists "catalog_products_admin_delete" on public.catalog_products;
create policy "catalog_products_admin_delete"
on public.catalog_products
for delete
to authenticated
using (public.is_catalog_admin());

drop policy if exists "catalog_admins_read_own_role" on public.catalog_admins;
create policy "catalog_admins_read_own_role"
on public.catalog_admins
for select
to authenticated
using (user_id = (select auth.uid()));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'product-images',
  'product-images',
  true,
  8388608,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "product_images_public_read" on storage.objects;
create policy "product_images_public_read"
on storage.objects
for select
to anon, authenticated
using (bucket_id = 'product-images');

drop policy if exists "product_images_admin_insert" on storage.objects;
create policy "product_images_admin_insert"
on storage.objects
for insert
to authenticated
with check (bucket_id = 'product-images' and public.is_catalog_admin());

drop policy if exists "product_images_admin_update" on storage.objects;
create policy "product_images_admin_update"
on storage.objects
for update
to authenticated
using (bucket_id = 'product-images' and public.is_catalog_admin())
with check (bucket_id = 'product-images' and public.is_catalog_admin());

drop policy if exists "product_images_admin_delete" on storage.objects;
create policy "product_images_admin_delete"
on storage.objects
for delete
to authenticated
using (bucket_id = 'product-images' and public.is_catalog_admin());

commit;
