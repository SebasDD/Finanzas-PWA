-- Migración v2: 15 MSI, días de pago tras corte (ej. Plata 30d / Nu 15d),
-- gastos para papás con tarjeta o cuenta, y Realtime para refresco automático.
-- Ejecutar UNA vez en el SQL Editor de Supabase.

-- 1. Plazo de pago en días tras la fecha de corte (ej. 15 para Nu, 20 para BBVA, 30 para Plata)
alter table public.cards add column if not exists payment_days smallint check (payment_days between 1 and 60);

-- 2. Permitir 15 MSI y compras para papás pagadas con cuenta o tarjeta
do $$
declare r record;
begin
  for r in
    select conname, pg_get_constraintdef(oid) as def
    from pg_constraint
    where conrelid = 'public.expenses'::regclass and contype = 'c'
  loop
    if r.def like '%msi_months%' or r.def like '%for_parents%' then
      execute format('alter table public.expenses drop constraint if exists %I', r.conname);
    end if;
  end loop;
end $$;

alter table public.expenses
  add constraint expenses_msi_months_check
  check (msi_months is null or msi_months in (3,6,9,12,15,18,24));

-- 3. Habilitar Realtime en expenses, parent_payments y profiles para refresco automático
do $$
declare t text;
begin
  foreach t in array array['expenses','parent_payments','profiles']
  loop
    if not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
    ) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
exception when others then
  -- Si la publicación no existe en este entorno, la app igual refresca con visibilitychange/polling
  null;
end $$;
