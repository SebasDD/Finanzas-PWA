-- Migración: roles padre / hijo. Ejecutar UNA vez en el SQL Editor (después de schema.sql).
-- Los usuarios que ya existen quedan automáticamente como "hijo".

alter table public.profiles add column if not exists role text not null default 'child' check (role in ('parent','child'));
alter table public.profiles add column if not exists email text;
alter table public.profiles add column if not exists link_code text unique;
alter table public.profiles add column if not exists parent_id uuid references auth.users on delete set null;
alter table public.profiles add column if not exists parent_email text;

-- Perfiles para usuarios existentes (hijos) y códigos de vinculación
insert into public.profiles (user_id, email, role, link_code)
select u.id, u.email, 'child', upper(substr(md5(random()::text || u.id::text), 1, 6))
from auth.users u
on conflict (user_id) do nothing;

update public.profiles p set email = u.email from auth.users u where u.id = p.user_id and p.email is null;
update public.profiles set link_code = upper(substr(md5(random()::text || user_id::text), 1, 6)) where link_code is null;

-- Perfil automático al registrarse (toma el rol elegido en la app)
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (user_id, email, role, link_code)
  values (
    new.id, new.email,
    case when new.raw_user_meta_data->>'role' = 'parent' then 'parent' else 'child' end,
    upper(substr(md5(random()::text || new.id::text), 1, 6))
  ) on conflict (user_id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- El papá puede ver el perfil (correo) de sus hijos vinculados
drop policy if exists "parent reads children" on public.profiles;
create policy "parent reads children" on public.profiles for select using (parent_id = auth.uid());

-- El papá ve SOLO las compras "para papás" de sus hijos vinculados
drop policy if exists "parent reads child expenses" on public.expenses;
create policy "parent reads child expenses" on public.expenses for select using (
  for_parents and exists (select 1 from public.profiles p where p.user_id = expenses.user_id and p.parent_id = auth.uid())
);

-- Vincular hijo con papá mediante el código del papá
create or replace function public.link_parent(code text) returns text
language plpgsql security definer set search_path = public as $$
declare p public.profiles;
begin
  select * into p from public.profiles where link_code = upper(trim(code)) and role = 'parent';
  if not found then raise exception 'Código no válido'; end if;
  if p.user_id = auth.uid() then raise exception 'No puedes vincularte contigo mismo'; end if;
  update public.profiles set parent_id = p.user_id, parent_email = p.email where user_id = auth.uid();
  return p.email;
end $$;
grant execute on function public.link_parent(text) to authenticated;

-- Pagos que el papá registra al hijo (el hijo los confirma)
create table if not exists public.parent_payments (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid not null default auth.uid() references auth.users on delete cascade,
  child_id uuid not null references auth.users on delete cascade,
  expense_ids uuid[] not null,
  amount numeric(14,2) not null check (amount > 0),
  note text,
  status text not null default 'pending' check (status in ('pending','confirmed','rejected')),
  created_at timestamptz not null default now(),
  confirmed_at timestamptz
);
alter table public.parent_payments enable row level security;

drop policy if exists "parent select" on public.parent_payments;
drop policy if exists "parent insert" on public.parent_payments;
drop policy if exists "parent delete" on public.parent_payments;
drop policy if exists "child select" on public.parent_payments;
drop policy if exists "child update" on public.parent_payments;

create policy "parent select" on public.parent_payments for select using (parent_id = auth.uid());
create policy "parent insert" on public.parent_payments for insert with check (
  parent_id = auth.uid() and exists (select 1 from public.profiles p where p.user_id = child_id and p.parent_id = auth.uid())
);
create policy "parent delete" on public.parent_payments for delete using (parent_id = auth.uid() and status = 'pending');
create policy "child select" on public.parent_payments for select using (child_id = auth.uid());
create policy "child update" on public.parent_payments for update using (child_id = auth.uid()) with check (child_id = auth.uid());
