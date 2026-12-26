-- ============================================================
-- Venantor Barber Shop - Supabase PostgreSQL Schema (Lengkap)
-- Jalankan script ini di Supabase Dashboard -> SQL Editor
-- ============================================================

-- 1. Tabel Kapster / Barber
create table if not exists public.barbers (
    id uuid primary key default gen_random_uuid(),
    name text not null,
    specialty text not null default 'Haircut',
    phone text default '',
    is_active boolean not null default true,
    rating numeric(2,1) not null default 5.0,
    created_at timestamptz not null default now()
);

-- 2. Tabel Layanan Cukur
create table if not exists public.services (
    id uuid primary key default gen_random_uuid(),
    name text not null,
    price integer not null,
    duration_minutes integer not null default 30,
    description text default '',
    is_active boolean not null default true,
    created_at timestamptz not null default now()
);

-- 3. Tabel Transaksi Cukur (+ Tambahan Product/Minum & Bukti QRIS)
create table if not exists public.bookings (
    id uuid primary key default gen_random_uuid(),
    customer_name text not null default 'Walk-in',
    customer_phone text default '',
    barber_id uuid references public.barbers(id) on delete set null,
    service_id uuid references public.services(id) on delete set null,
    barber_name text not null,
    service_name text not null,
    addons_label text default '',
    service_price integer not null default 0,
    addon_price integer not null default 0,
    total_price integer not null default 0,
    payment_method text not null default 'Tunai',
    proof_image text default '',
    booking_date text not null,
    booking_time text not null,
    status text not null default 'completed',
    notes text default '',
    created_at timestamptz not null default now()
);

-- 4. Tabel Menu Product & Minum
create table if not exists public.retail_items (
    id uuid primary key default gen_random_uuid(),
    name text not null,
    price integer not null,
    category text not null default 'Product',
    created_at timestamptz not null default now()
);

-- 5. Tabel Penjualan Product & Minum Terpisah (100% Masuk Toko)
create table if not exists public.retail_sales (
    id uuid primary key default gen_random_uuid(),
    item_name text not null,
    category text not null default 'Product',
    price integer not null default 0,
    payment_method text not null default 'Tunai',
    proof_image text default '',
    date text not null,
    time text not null,
    created_at timestamptz not null default now()
);

create index if not exists idx_bookings_date on public.bookings(booking_date);
create index if not exists idx_retail_sales_date on public.retail_sales(date);

-- Row Level Security (RLS)
alter table public.barbers enable row level security;
alter table public.services enable row level security;
alter table public.bookings enable row level security;
alter table public.retail_items enable row level security;
alter table public.retail_sales enable row level security;

create policy "Allow all barbers" on public.barbers for all using (true) with check (true);
create policy "Allow all services" on public.services for all using (true) with check (true);
create policy "Allow all bookings" on public.bookings for all using (true) with check (true);
create policy "Allow all retail_items" on public.retail_items for all using (true) with check (true);
create policy "Allow all retail_sales" on public.retail_sales for all using (true) with check (true);

grant usage on schema public to anon, authenticated;
grant all on table public.barbers, public.services, public.bookings, public.retail_items, public.retail_sales to anon, authenticated;

-- Seed Data Awal
insert into public.barbers (name, specialty, is_active, rating) values
('Rizky', 'Haircut & Perming', true, 4.9),
('Dimas', 'Haircut & Colour', true, 4.8),
('Bagas', 'Cornrow & Styling', true, 4.7);

insert into public.services (name, price, duration_minutes) values
('Haircut', 25000, 30),
('Haircut & Shave', 30000, 35),
('Haircut & Wash', 35000, 40),
('Haircut, Shave & Wash', 40000, 45),
('Perming', 250000, 90),
('Hairlight', 250000, 90),
('FullColour', 350000, 120),
('Cornrow', 450000, 150);

insert into public.retail_items (name, price, category) values
('Clay 30g', 30000, 'Product'),
('Clay 60g', 45000, 'Product'),
('WaterBase (30K)', 30000, 'Product'),
('WaterBase (45K)', 45000, 'Product'),
('HairPowder', 35000, 'Product'),
('HairCream', 35000, 'Product'),
('HairVitamin', 35000, 'Product'),
('Minuman', 5000, 'Minum');
