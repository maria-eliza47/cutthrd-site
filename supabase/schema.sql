-- ============================================================================
-- CUTTHRD® — Production Supabase Schema, RLS, Storage, Atomic RPC & Seed Data
-- Rulează acest script o singură dată în Supabase -> SQL Editor -> Run.
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. Lista administratorilor (Maria & Alina — editabilă și din /admin)
create table if not exists public.admin_users (
  email text primary key,
  display_name text not null,
  created_at timestamptz not null default now()
);

insert into public.admin_users (email, display_name) values
  ('blapivus@gmail.com', 'Maria'),
  ('calinoiualina9@gmail.com', 'Alina')
on conflict (email) do nothing;

-- Helper function pentru a verifica dacă utilizatorul logat este admin
create or replace function public.is_cutthrd_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admin_users
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

-- 2. Produse (1 of 1)
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  price_ron integer not null check (price_ron > 0),
  category text not null check (category in ('hoodies', 'tshirts', 'pants', 'accessories')),
  size text not null,
  measurements text not null default '',
  material text not null default '',
  care_instructions text not null default '',
  description text not null default '',
  techniques text[] not null default '{}',
  images text[] not null default '{}',
  stock integer not null default 1 check (stock >= 0),
  is_unique boolean not null default true,
  featured boolean not null default false,
  created_at timestamptz not null default now()
);

-- 3. Galerie / Lookbook (foto & video)
create table if not exists public.gallery_items (
  id uuid primary key default gen_random_uuid(),
  image text not null,
  caption text not null,
  tag text not null default 'LOOKBOOK',
  product_slug text,
  created_at timestamptz not null default now()
);

-- 3b. Events (târguri, pop-ups, clipuri & fotografii)
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  event_date text not null,
  location text not null default '',
  status text not null default 'upcoming' check (status in ('upcoming', 'past')),
  description text not null default '',
  media jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

-- 4. Comenzi
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text unique not null,
  user_id uuid references auth.users(id) on delete set null,
  user_email text not null default '',
  customer_name text not null,
  customer_phone text not null,
  contact_method text not null default 'instagram' check (contact_method in ('instagram', 'phone')),
  instagram_handle text,
  delivery_method text not null default 'easybox' check (delivery_method in ('easybox', 'courier_door')),
  easybox_city text,
  easybox_name text,
  easybox_address text,
  delivery_county text,
  delivery_city text,
  delivery_address text,
  delivery_postal_code text,
  items jsonb not null,
  subtotal_ron integer not null,
  shipping_ron integer not null,
  total_ron integer not null,
  stripe_session_id text,
  status text not null default 'pending_confirmation' check (status in ('pending_confirmation', 'paid', 'preparing', 'shipped_easybox', 'delivered')),
  created_at timestamptz not null default now()
);

alter table public.orders add column if not exists contact_method text not null default 'instagram';
alter table public.orders add column if not exists instagram_handle text;
alter table public.orders drop constraint if exists orders_contact_method_check;
alter table public.orders add constraint orders_contact_method_check check (contact_method in ('instagram', 'phone'));
alter table public.orders drop constraint if exists orders_status_check;
alter table public.orders add constraint orders_status_check check (status in ('pending_confirmation', 'paid', 'preparing', 'shipped_easybox', 'delivered'));
alter table public.orders alter column status set default 'pending_confirmation';

-- 5. Recenzii
create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  author_name text not null,
  rating integer not null check (rating between 1 and 5),
  comment text not null,
  approved boolean not null default true,
  created_at timestamptz not null default now()
);

-- 6. Favorite
create table if not exists public.favorites (
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, product_id)
);

-- 7. Setări magazin
create table if not exists public.store_settings (
  id integer primary key default 1 check (id = 1),
  shipping_fee_ron integer not null default 18,
  courier_fee_ron integer not null default 22,
  free_shipping_threshold_ron integer not null default 400,
  announcement_text text not null,
  instagram_url text not null,
  tiktok_url text not null,
  contact_email text not null default '',
  require_review_approval boolean not null default false
);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================
alter table public.admin_users enable row level security;
alter table public.products enable row level security;
alter table public.gallery_items enable row level security;
alter table public.events enable row level security;
alter table public.orders enable row level security;
alter table public.reviews enable row level security;
alter table public.favorites enable row level security;
alter table public.store_settings enable row level security;

-- Permisiuni explicite pentru rolurile anon și authenticated (necesare în proiectele noi Supabase)
grant usage on schema public to anon, authenticated;
grant select on public.products, public.gallery_items, public.events, public.reviews, public.store_settings to anon, authenticated;
grant insert on public.reviews to anon, authenticated;
grant select, insert, update, delete on public.products, public.gallery_items, public.events, public.orders, public.reviews, public.favorites, public.store_settings, public.admin_users to authenticated;

-- Admin Users: utilizatorul își poate verifica propriul email; adminii gestionează echipa
drop policy if exists "Users check own admin status" on public.admin_users;
create policy "Users check own admin status" on public.admin_users
  for select using (lower(email) = lower(coalesce(auth.jwt() ->> 'email', '')) or public.is_cutthrd_admin());

drop policy if exists "Admins manage admin_users" on public.admin_users;
create policy "Admins manage admin_users" on public.admin_users
  for all using (public.is_cutthrd_admin()) with check (public.is_cutthrd_admin());

-- Produse: oricine vede, DOAR adminii modifică
drop policy if exists "Public read products" on public.products;
create policy "Public read products" on public.products for select using (true);

drop policy if exists "Admin write products" on public.products;
create policy "Admin write products" on public.products for all using (public.is_cutthrd_admin()) with check (public.is_cutthrd_admin());

-- Galerie: oricine vede, DOAR adminii modifică
drop policy if exists "Public read gallery" on public.gallery_items;
create policy "Public read gallery" on public.gallery_items for select using (true);

drop policy if exists "Admin write gallery" on public.gallery_items;
create policy "Admin write gallery" on public.gallery_items for all using (public.is_cutthrd_admin()) with check (public.is_cutthrd_admin());

-- Events: oricine vede, DOAR adminii modifică
drop policy if exists "Public read events" on public.events;
create policy "Public read events" on public.events for select using (true);

drop policy if exists "Admin write events" on public.events;
create policy "Admin write events" on public.events for all using (public.is_cutthrd_admin()) with check (public.is_cutthrd_admin());

-- Recenzii
drop policy if exists "Public read approved reviews" on public.reviews;
create policy "Public read approved reviews" on public.reviews
  for select using (approved = true or public.is_cutthrd_admin());

drop policy if exists "Insert review" on public.reviews;
create policy "Insert review" on public.reviews for insert with check (true);

drop policy if exists "Admin manage reviews" on public.reviews;
create policy "Admin manage reviews" on public.reviews
  for all using (public.is_cutthrd_admin()) with check (public.is_cutthrd_admin());

-- Comenzi: clientul își vede comenzile proprii; adminii văd și actualizează tot
drop policy if exists "Users read own orders" on public.orders;
create policy "Users read own orders" on public.orders for select using (
  auth.uid() = user_id
  or lower(user_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  or public.is_cutthrd_admin()
);

drop policy if exists "Admin manage orders" on public.orders;
create policy "Admin manage orders" on public.orders
  for all using (public.is_cutthrd_admin()) with check (public.is_cutthrd_admin());

-- Favorite
drop policy if exists "Users manage own favorites" on public.favorites;
create policy "Users manage own favorites" on public.favorites
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Setări magazin
drop policy if exists "Public read settings" on public.store_settings;
create policy "Public read settings" on public.store_settings for select using (true);

drop policy if exists "Admin write settings" on public.store_settings;
create policy "Admin write settings" on public.store_settings
  for all using (public.is_cutthrd_admin()) with check (public.is_cutthrd_admin());

-- ============================================================================
-- STORAGE BUCKET & POLICIES (cutthrd-media)
-- ============================================================================
insert into storage.buckets (id, name, public)
values ('cutthrd-media', 'cutthrd-media', true)
on conflict (id) do update set public = true;

drop policy if exists "Public read cutthrd-media" on storage.objects;
create policy "Public read cutthrd-media" on storage.objects
  for select using (bucket_id = 'cutthrd-media');

drop policy if exists "Admin upload cutthrd-media" on storage.objects;
create policy "Admin upload cutthrd-media" on storage.objects
  for insert with check (bucket_id = 'cutthrd-media' and public.is_cutthrd_admin());

drop policy if exists "Admin update cutthrd-media" on storage.objects;
create policy "Admin update cutthrd-media" on storage.objects
  for update using (bucket_id = 'cutthrd-media' and public.is_cutthrd_admin());

drop policy if exists "Admin delete cutthrd-media" on storage.objects;
create policy "Admin delete cutthrd-media" on storage.objects
  for delete using (bucket_id = 'cutthrd-media' and public.is_cutthrd_admin());

-- ============================================================================
-- ATOMIC 1-OF-1 ORDER PLACEMENT RPC
-- Blochează piesele unicat la nivel de tranzacție ca să nu poată fi cumpărate de 2 ori.
-- ============================================================================
drop function if exists public.place_cutthrd_order(
  text, text, text, text, text, text, text, text, text, text, text, uuid[]
);

create or replace function public.place_cutthrd_order(
  p_customer_name text,
  p_customer_email text,
  p_customer_phone text,
  p_delivery_method text,
  p_easybox_city text,
  p_easybox_name text,
  p_easybox_address text,
  p_delivery_county text,
  p_delivery_city text,
  p_delivery_address text,
  p_delivery_postal_code text,
  p_product_ids uuid[],
  p_contact_method text default 'instagram',
  p_instagram_handle text default null
)
returns public.orders
language plpgsql
security definer
set search_path = public
as $$
declare
  v_prod record;
  v_items jsonb := '[]'::jsonb;
  v_subtotal integer := 0;
  v_shipping integer := 0;
  v_total integer := 0;
  v_settings record;
  v_order public.orders;
  v_found_count integer := 0;
begin
  if p_product_ids is null or array_length(p_product_ids, 1) is null then
    raise exception 'Coșul este gol.';
  end if;

  for v_prod in
    select * from public.products
    where id = any(p_product_ids)
    for update
  loop
    v_found_count := v_found_count + 1;
    if v_prod.stock <= 0 then
      raise exception 'Piesa „%” a fost deja vândută (1 of 1).', v_prod.title;
    end if;

    update public.products
    set stock = stock - 1
    where id = v_prod.id;

    v_subtotal := v_subtotal + v_prod.price_ron;
    v_items := v_items || jsonb_build_array(
      jsonb_build_object(
        'productId', v_prod.id::text,
        'slug', v_prod.slug,
        'title', v_prod.title,
        'priceRon', v_prod.price_ron,
        'image', coalesce(v_prod.images[1], '/images/cutthrd-logo.png'),
        'size', v_prod.size
      )
    );
  end loop;

  if v_found_count = 0 then
    raise exception 'Produsele selectate nu mai există.';
  end if;

  select * into v_settings from public.store_settings where id = 1;
  if not found then
    v_shipping := case when p_delivery_method = 'courier_door' then 22 else 18 end;
    if v_subtotal >= 400 then v_shipping := 0; end if;
  else
    if v_subtotal >= v_settings.free_shipping_threshold_ron then
      v_shipping := 0;
    elsif p_delivery_method = 'courier_door' then
      v_shipping := v_settings.courier_fee_ron;
    else
      v_shipping := v_settings.shipping_fee_ron;
    end if;
  end if;

  v_total := v_subtotal + v_shipping;

  insert into public.orders (
    order_number,
    user_id,
    user_email,
    customer_name,
    customer_phone,
    contact_method,
    instagram_handle,
    delivery_method,
    easybox_city,
    easybox_name,
    easybox_address,
    delivery_county,
    delivery_city,
    delivery_address,
    delivery_postal_code,
    items,
    subtotal_ron,
    shipping_ron,
    total_ron,
    status
  )
  values (
    'CT-' || floor(100000 + random() * 900000)::int::text,
    auth.uid(),
    lower(trim(coalesce(p_customer_email, ''))),
    trim(p_customer_name),
    trim(p_customer_phone),
    case when p_contact_method = 'phone' then 'phone' else 'instagram' end,
    nullif(trim(coalesce(p_instagram_handle, '')), ''),
    p_delivery_method,
    nullif(trim(coalesce(p_easybox_city, '')), ''),
    nullif(trim(coalesce(p_easybox_name, '')), ''),
    nullif(trim(coalesce(p_easybox_address, '')), ''),
    nullif(trim(coalesce(p_delivery_county, '')), ''),
    nullif(trim(coalesce(p_delivery_city, '')), ''),
    nullif(trim(coalesce(p_delivery_address, '')), ''),
    nullif(trim(coalesce(p_delivery_postal_code, '')), ''),
    v_items,
    v_subtotal,
    v_shipping,
    v_total,
    'pending_confirmation'
  )
  returning * into v_order;

  return v_order;
end;
$$;

grant execute on function public.place_cutthrd_order(
  text, text, text, text, text, text, text, text, text, text, text, uuid[], text, text
) to anon, authenticated;

-- ============================================================================
-- SEED DATA INIȚIAL (Idempotent)
-- ============================================================================
insert into public.store_settings (
  id,
  shipping_fee_ron,
  courier_fee_ron,
  free_shipping_threshold_ron,
  announcement_text,
  instagram_url,
  tiktok_url,
  contact_email,
  require_review_approval
)
values (
  1,
  18,
  22,
  400,
  '1 OF 1 HANDMADE • NO FACTORY LINE • DESTROY THE BASIC • LIVRARE ÎN TOATĂ ROMÂNIA',
  'https://www.instagram.com/cutthrd',
  'https://www.tiktok.com/@cutthrd?_r=1&_t=ZN-9BzMuDINbyo',
  '',
  false
)
on conflict (id) do nothing;

insert into public.products (
  slug, title, price_ron, category, size, measurements, material, care_instructions, description, techniques, images, stock, is_unique, featured, created_at
) values
(
  'red-chain-spray-oversized-tee',
  'red chain spray oversized tee',
  240,
  'tshirts',
  'M / L (Oversized)',
  'Piept: 56 cm • Lungime: 72 cm',
  '100% bumbac alb, guler tăiat cu piercing-uri metalice și spray textil',
  'Spălare manuală la max 30°C pe dos. Nu călca peste zona pictată.',
  'Tricou oversized alb customizat manual cu lanț roșu & negru aplicat cu spray, tăietură dublă la guler prinsă cu inele metalice și logo CUTTHRD lateral.',
  array['1 of 1', 'spray painted', 'freehand cut', 'applied eyelets'],
  array['/images/studio-red-chain-tee-1.jpg', '/images/studio-red-chain-tee-2.jpg'],
  1, true, true, '2026-12-06T12:00:00Z'
),
(
  'altered-bleached-chain-sweatshirt',
  'altered bleached chain sweatshirt',
  330,
  'hoodies',
  'L (Oversized)',
  'Piept: 63 cm • Lungime: 70 cm',
  'Fleece bumbac 400gsm decolorat manual, ținte piramidă și tiv franjurat',
  'Spălare delicată la 30°C pe dos, fără uscător.',
  'Bluză/sweatshirt oversized maro-nisipiu cu lanțuri bleached diagonal, print gothic ALTERED alb pe spate, tăieturi distressed și ținte metalice aplicate manual.',
  array['1 of 1', 'upcycled', 'distressed', 'reworked'],
  array['/images/studio-altered-sweat-1.jpg', '/images/studio-altered-sweat-2.jpg'],
  1, true, true, '2026-12-05T12:00:00Z'
),
(
  'xotwod-distressed-baggy-jeans',
  'xotwod distressed baggy jeans',
  370,
  'pants',
  'M (Baggy Fit)',
  'Talie: 76 cm • Șold: 102 cm • Lungime: 106 cm',
  'Denim 100% bumbac deschis la culoare, strasuri roșii pe buzunar',
  'Spălare manuală pe dos în apă rece.',
  'Blugi baggy deschiși la culoare cu lettering XOTWOD roșu spray-painted în față, tăieturi distressed la genunchi și buzunar spate acoperit cu strasuri roșii + XO pictat.',
  array['1 of 1', 'spray painted', 'distressed', 'rhinestones'],
  array['/images/studio-xotwod-jeans-1.jpg', '/images/studio-xotwod-jeans-2.jpg'],
  1, true, true, '2026-12-04T12:00:00Z'
),
(
  '222-444-blue-leopard-chain-top',
  '222/444 blue leopard chain top',
  230,
  'tshirts',
  'S / M (Cropped)',
  'Bust: 40–44 cm • Lungime: 42 cm',
  'Bumbac stretch alb cu inserții de dantelă și lanțuri metalice în talie',
  'Spălare manuală delicată la 30°C.',
  'Top cropped asimetric pictat manual cu model leopard albastru cobalt, text 222 / SEXY / 444 / YOU pe spate și lanțuri argintii cu cristale pe laterale.',
  array['1 of 1', 'hand painted', 'freehand cut', 'reworked'],
  array['/images/studio-222-top-front.jpg', '/images/studio-222-top-back.jpg'],
  1, true, true, '2026-12-03T12:00:00Z'
),
(
  'lace-up-reworked-leather-pants',
  'lace-up reworked leather pants',
  390,
  'pants',
  'S / M (Talie medie)',
  'Talie: 72 cm • Șold: 96 cm • Lungime: 103 cm',
  'Piele ecologică premium upcycled, șireturi laterale și capse argintii',
  'Ștergere cu lavetă umedă și soluție delicată pentru piele eco.',
  'Pantaloni negri din piele eco reconstruiți cu șireturi laterale pe toată lungimea picioarelor, capse la buzunare și motive gothic cu strasuri pe buzunarele din spate.',
  array['1 of 1', 'reworked', 'applied eyelets', 'rhinestones'],
  array['/images/studio-leather-pants-1.jpg', '/images/studio-leather-pants-2.jpg', '/images/prod-leather-pants.jpg'],
  1, true, true, '2026-12-02T12:00:00Z'
),
(
  'red-rosary-vampire-distressed-jeans',
  'red rosary vampire distressed jeans',
  360,
  'pants',
  'M (Baggy Straight)',
  'Talie: 78 cm • Lungime: 106 cm',
  'Denim 100% bumbac ecru, ținte piramidă, petic textil scris manual',
  'Spălare manuală la 30°C pe dos.',
  'Blugi baggy crem cu rozariu pictat cu spray roșu în față, ținte pe buzunar, colți de vampir pictați pe buzunarul din spate și petic roșu-negru aplicat pe gambă.',
  array['1 of 1', 'spray painted', 'distressed', 'hand painted'],
  array['/images/studio-vampire-jeans-front.jpg', '/images/studio-vampire-jeans-back.jpg'],
  1, true, true, '2026-12-01T12:00:00Z'
),
(
  'neon-rosary-cropped-tank',
  'neon rosary cropped tank',
  195,
  'tshirts',
  'S / M (Cropped)',
  'Bust: 40 cm • Lungime: 43 cm',
  'Bumbac striat negru, ace de siguranță laterale, vopsea neon',
  'Spălare manuală la 30°C pe dos.',
  'Top negru cropped cu lanț/rozariu pictat în verde neon glow pe spate și lateral, text experimental și fantă laterală prinsă cu ace de siguranță.',
  array['1 of 1', 'spray painted', 'freehand cut'],
  array['/images/studio-neon-rosary-1.jpg', '/images/studio-neon-rosary-2.jpg'],
  1, true, true, '2026-11-28T12:00:00Z'
),
(
  'red-lace-spray-rhinestone-tank',
  'red lace spray rhinestone tank',
  210,
  'tshirts',
  'S (Stretch fit)',
  'Bust: 38–42 cm • Lungime: 41 cm',
  'Bumbac rib alb, vopsea textilă roșie și micro-strasuri aplicate manual',
  'Spălare strict manuală în apă rece.',
  'Maiou alb cropped cu stencil roșu spray-painted în zona bustului și sute de micro-strasuri aplicate manual pe partea inferioară.',
  array['1 of 1', 'spray painted', 'rhinestones'],
  array['/images/studio-red-lace-tank.jpg'],
  1, true, true, '2026-11-25T12:00:00Z'
),
(
  'golden-striped-distressed-bodysuit',
  'golden striped distressed bodysuit',
  260,
  'tshirts',
  'S (Stretch fit)',
  'Bust: 36–42 cm • Lungime totală: 68 cm',
  'Mesh semi-transparent cu inserții aurii și ținte metalice la guler',
  'Spălare strict manuală în apă rece, uscare pe umeraș.',
  'Bodysuit off-shoulder cu mâneci lungi, textură tiger-stripe aurie, tăieturi manuale pe piept, talie și brațe și mini-ținte aplicate pe decolteu.',
  array['1 of 1', 'distressed', 'freehand cut'],
  array['/images/prod-golden-bodysuit-1.jpg', '/images/prod-golden-bodysuit-2.jpg'],
  1, true, false, '2026-11-20T12:00:00Z'
),
(
  'black-rhinestone-cap',
  'black rhinestone cap',
  160,
  'accessories',
  'One Size (Reglabilă)',
  'Circumferință ajustabilă: 54–61 cm',
  'Bumbac twill negru, cristale negre și vopsea glitter',
  'Curățare locală cu lavetă umedă; evită spălarea la mașină.',
  'Șapcă neagră customizată manual cu cristale aplicate pe cusături, cruce laterală și finisaj glitter-paint pe logo și cozoroc.',
  array['1 of 1', 'rhinestones', 'glitter paint'],
  array['/images/prod-rhinestone-cap.jpg'],
  1, true, false, '2026-11-15T12:00:00Z'
),
(
  'cyber-sigil-oversized-hoodie',
  'cyber-sigil oversized hoodie',
  340,
  'hoodies',
  'L (Oversized)',
  'Piept: 64 cm • Lungime: 71 cm',
  'Fleece gros din bumbac 420gsm, capse metalice pe glugă',
  'Spălare la 30°C pe dos, fără uscător automat.',
  'Hanorac negru oversized cu print cyber-sigil alb pe glugă, capse metalice pe marginea glugii și tăieturi reworked pe mâneci.',
  array['1 of 1', 'upcycled', 'hand painted', 'applied eyelets'],
  array['/images/prod-cyber-hoodie.jpg'],
  1, true, false, '2026-11-10T12:00:00Z'
),
(
  'silhouette-distressed-grey-hoodie',
  'silhouette distressed grey hoodie',
  320,
  'hoodies',
  'M (Oversized)',
  'Piept: 61 cm • Lungime: 68 cm',
  'Bumbac fleece melange gri, detalii lanț și spray stencil',
  'Spălare manuală la 30°C.',
  'Piesă de arhivă vândută: hanorac gri cu tăieturi distressed pe mâneci și siluetă stencil albă aplicată manual cu spray.',
  array['1 of 1', 'spray painted', 'distressed'],
  array['/images/prod-grey-hoodie.jpg'],
  0, true, false, '2026-10-30T12:00:00Z'
)
on conflict (slug) do nothing;

insert into public.gallery_items (image, caption, tag, product_slug, created_at)
select * from (values
  ('/images/studio-red-chain-tee-1.jpg', 'Red chain spray oversized tee — Studio Shoot A/W 2026.', 'LOOKBOOK', 'red-chain-spray-oversized-tee', '2026-12-06T12:00:00Z'::timestamptz),
  ('/images/studio-altered-sweat-2.jpg', 'ALTERED bleached chain sweatshirt — spate & detalii ținte.', 'LOOKBOOK', 'altered-bleached-chain-sweatshirt', '2026-12-05T12:00:00Z'::timestamptz),
  ('/images/process-xotwod-spray.jpg', 'Șablon tăiat manual & spray textil pentru blugii XOTWOD.', 'STUDIO PROCESS', 'xotwod-distressed-baggy-jeans', '2026-12-04T12:00:00Z'::timestamptz),
  ('/images/process-stencils-jeans.jpg', 'Atelier CUTTHRD — șabloane decupate manual și probe pe denim.', 'STUDIO PROCESS', 'red-rosary-vampire-distressed-jeans', '2026-12-03T12:00:00Z'::timestamptz),
  ('/images/studio-leather-pants-1.jpg', 'Lace-up reworked leather pants — editorial studio fit.', 'LOOKBOOK', 'lace-up-reworked-leather-pants', '2026-12-02T12:00:00Z'::timestamptz),
  ('/images/process-dremel-hoodie.jpg', 'Finisaje distressed cu freza pe manșete și aplicare ținte.', 'STUDIO PROCESS', null, '2026-12-01T12:00:00Z'::timestamptz),
  ('/images/process-beanie-studs.jpg', 'Aplicare manuală de ținte & stencil zebra CUTTHRD.', 'STUDIO PROCESS', null, '2026-11-29T12:00:00Z'::timestamptz),
  ('/images/process-tank-eyelets.jpg', 'Pregătirea bazei & cleștele pentru capse metalice.', 'STUDIO PROCESS', null, '2026-11-27T12:00:00Z'::timestamptz),
  ('/images/studio-222-top-front.jpg', '222/444 blue leopard chain top — lookbook fit.', 'LOOKBOOK', '222-444-blue-leopard-chain-top', '2026-11-25T12:00:00Z'::timestamptz),
  ('/images/studio-neon-rosary-1.jpg', 'Neon rosary cropped tank — studio session.', 'LOOKBOOK', 'neon-rosary-cropped-tank', '2026-11-22T12:00:00Z'::timestamptz)
) as v(image, caption, tag, product_slug, created_at)
where not exists (select 1 from public.gallery_items limit 1);

notify pgrst, 'reload schema';
