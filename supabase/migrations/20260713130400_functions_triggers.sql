-- Funcoes e triggers de infraestrutura.

-- ----------------------------------------------------------------------------
-- updated_at: mantem a coluna sincronizada em cada UPDATE.
-- ----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger set_updated_at_profiles
  before update on public.profiles
  for each row execute function public.set_updated_at();

create trigger set_updated_at_categories
  before update on public.categories
  for each row execute function public.set_updated_at();

create trigger set_updated_at_gifts
  before update on public.gifts
  for each row execute function public.set_updated_at();

create trigger set_updated_at_reservations
  before update on public.reservations
  for each row execute function public.set_updated_at();

create trigger set_updated_at_site_settings
  before update on public.site_settings
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- is_admin(): autorizacao usada por policies e funcoes. SECURITY DEFINER para
-- ler public.profiles sem recursao de RLS. search_path fixo por seguranca.
-- ----------------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
      and is_active
  );
$$;

-- ----------------------------------------------------------------------------
-- handle_new_user(): ao criar um usuario em auth.users, cria um profile viewer.
-- ----------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    nullif(new.raw_user_meta_data ->> 'full_name', ''),
    'viewer'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ----------------------------------------------------------------------------
-- site_settings: garante registro unico (singleton) sem colunas extras.
-- ----------------------------------------------------------------------------
create or replace function public.enforce_site_settings_singleton()
returns trigger
language plpgsql
as $$
begin
  if (select count(*) from public.site_settings) >= 1 then
    raise exception 'site_settings deve conter exatamente um registro';
  end if;
  return new;
end;
$$;

create trigger site_settings_singleton
  before insert on public.site_settings
  for each row execute function public.enforce_site_settings_singleton();
