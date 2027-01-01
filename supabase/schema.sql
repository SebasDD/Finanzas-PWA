-- Esquema Supabase (PostgreSQL). Ejecutar en SQL Editor.
create extension if not exists "pgcrypto";

create type account_type as enum ('cash','debit','savings');
create type inv_type as enum ('stock','etf','crypto','fixed');
create type currency as enum ('MXN','USD');

create table accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null,
  type account_type not null,
  balance numeric(14,2) not null default 0,
  color text not null default '#2563eb',
  yield_pct numeric(5,2),
  created_at timestamptz default now()
);

create table cards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null,
  bank text not null,
  last4 char(4) not null,
  credit_limit numeric(14,2) not null,
  color text not null default '#1e3a8a',
  cut_day smallint not null check (cut_day between 1 and 31),
  due_day smallint not null check (due_day between 1 and 31),
  payment_days smallint check (payment_days between 1 and 60),
  created_at timestamptz default now()
);

create table recurring_incomes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null,
  amount numeric(14,2) not null,
  frequency text not null check (frequency in ('monthly','biweekly')),
  day smallint not null default 1,
  account_id uuid references accounts on delete set null,
  auto boolean not null default true,
  last_applied date not null default current_date
);

create table incomes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  concept text not null,
  amount numeric(14,2) not null,
  category text not null,
  date date not null default current_date,
  account_id uuid references accounts on delete set null,
  recurring_id uuid references recurring_incomes on delete set null
);

-- Gastos, compras a MSI (msi_months not null) y compras para papás (for_parents = true)
create table expenses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  concept text not null,
  amount numeric(14,2) not null,          -- total de la compra
  category text not null,
  date date not null default current_date,
  account_id uuid references accounts on delete set null,
  card_id uuid references cards on delete cascade,
  for_parents boolean not null default false,
  reimbursed boolean not null default false,
  reimbursed_at date,
  reimbursed_account_id uuid references accounts on delete set null,
  receipt_url text,                       -- URL en Storage bucket "tickets"
  msi_months smallint check (msi_months in (3,6,9,12,15,18,24)),
  check (account_id is not null or card_id is not null)
);

create table card_payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  card_id uuid not null references cards on delete cascade,
  account_id uuid references accounts on delete set null,
  amount numeric(14,2) not null,
  date date not null default current_date
);

create table transfers (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  from_id uuid not null references accounts on delete cascade,
  to_id uuid not null references accounts on delete cascade,
  amount numeric(14,2) not null check (amount > 0),
  date date not null default current_date
);

create table investments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  type inv_type not null,
  symbol text not null,
  name text not null,
  qty numeric(20,8) not null,
  avg_price numeric(20,6) not null,       -- renta fija: capital invertido (qty = 1)
  currency currency not null default 'MXN',
  rate numeric(6,3),                      -- renta fija: tasa anual %
  start_date date
);

create table profiles (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  onboarded boolean not null default false
);

-- Row Level Security: cada usuario sólo ve lo suyo
do $$
declare t text;
begin
  foreach t in array array['accounts','cards','recurring_incomes','incomes','expenses','card_payments','transfers','investments','profiles']
  loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy "own rows" on %I for all using (user_id = auth.uid()) with check (user_id = auth.uid())', t);
  end loop;
end $$;

-- Vista útil: deuda por tarjeta (cargos - pagos)
create view card_balances as
select c.id as card_id, c.user_id,
  coalesce((select sum(amount) from expenses e where e.card_id = c.id),0)
  - coalesce((select sum(amount) from card_payments p where p.card_id = c.id),0) as used
from cards c;

-- Storage para fotos de tickets
insert into storage.buckets (id, name, public) values ('tickets','tickets', true) on conflict do nothing;
create policy "tickets upload" on storage.objects for insert to authenticated with check (bucket_id = 'tickets' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "tickets delete" on storage.objects for delete to authenticated using (bucket_id = 'tickets' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "tickets read" on storage.objects for select using (bucket_id = 'tickets');
