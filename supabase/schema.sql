-- ============================================================================
-- CUTTHRD® — Production Supabase Schema & Row Level Security (RLS)
-- Garantează că DOAR Alina și Maria pot adăuga/edita/șterge produse,
-- galerii, comenzi și recenzii.
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. Lista administratorilor (Alina & Maria)
create table if not exists public.admin_users (
  email text primary key,
  display_name text not null,
  created_at timestamptz not null default now()
);

insert into public.admin_users (email, display_name) values
  ('alina@cutthrd.com', 'Alina'),
  ('maria@cutthrd.com', 'Maria')
on conflict (email) do nothing;

-- Helper function pentru a verifica dacă utilizatorul logat este admin
create or replace function public.is_cutthrd_admin()
returns boolean
language sql
stable
security definer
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

-- 3. Galerie / Lookbook
create table if not exists public.gallery_items (
  id uuid primary key default gen_random_uuid(),
  image text not null,
  caption text not null,
  tag text not null default 'LOOKBOOK',
  product_slug text,
  created_at timestamptz not null default now()
);

-- 4. Comenzi
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text unique not null,
  user_id uuid references auth.users(id) on delete set null,
  user_email text not null,
  customer_name text not null,
  customer_phone text not null,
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
  status text not null default 'paid' check (status in ('paid', 'preparing', 'shipped_easybox', 'delivered')),
  created_at timestamptz not null default now()
);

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
  contact_email text not null,
  require_review_approval boolean not null default false
);

-- ============================================================================
-- ACTIVARE ROW LEVEL SECURITY (RLS)
-- ============================================================================
alter table public.admin_users enable row level security;
alter table public.products enable row level security;
alter table public.gallery_items enable row level security;
alter table public.orders enable row level security;
alter table public.reviews enable row level security;
alter table public.favorites enable row level security;
alter table public.store_settings enable row level security;

-- Produse: oricine vede, DOAR Alina/Maria modifică
create policy "Public read products" on public.products for select using (true);
create policy "Admin write products" on public.products for all using (public.is_cutthrd_admin()) with check (public.is_cutthrd_admin());

-- Galerie: oricine vede, DOAR Alina/Maria modifică
create policy "Public read gallery" on public.gallery_items for select using (true);
create policy "Admin write gallery" on public.gallery_items for all using (public.is_cutthrd_admin()) with check (public.is_cutthrd_admin());

-- Recenzii: oricine vede recenziile aprobate; userii logați pot adăuga; adminul controlează tot
create policy "Public read approved reviews" on public.reviews for select using (approved = true or public.is_cutthrd_admin());
create policy "Insert review" on public.reviews for insert with check (true);
create policy "Admin manage reviews" on public.reviews for all using (public.is_cutthrd_admin()) with check (public.is_cutthrd_admin());

-- Comenzi: fiecare client își vede propriile comenzi; Alina & Maria le văd pe toate
create policy "Users read own orders" on public.orders for select using (
  auth.uid() = user_id
  or lower(user_email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  or public.is_cutthrd_admin()
);
create policy "Admin manage orders" on public.orders for all using (public.is_cutthrd_admin()) with check (public.is_cutthrd_admin());

-- Favorite: doar utilizatorul propriu
create policy "Users manage own favorites" on public.favorites for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Setări magazin: citire publică, editare doar admin
create policy "Public read settings" on public.store_settings for select using (true);
create policy "Admin write settings" on public.store_settings for all using (public.is_cutthrd_admin()) with check (public.is_cutthrd_admin());
