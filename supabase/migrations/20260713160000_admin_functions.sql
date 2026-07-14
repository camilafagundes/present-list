-- ============================================================================
-- Funcoes administrativas. Todas SECURITY DEFINER com guarda public.is_admin()
-- no inicio (autenticacao + papel verificados no banco). search_path explicito.
-- Concedidas apenas a `authenticated` (a guarda interna barra nao-admins).
-- Erros: P0001 acesso negado; P0002 nao encontrado; P0009 transicao invalida.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- admin_dashboard_stats: indicadores do painel em UMA unica consulta.
-- Prefere-se esta funcao a varias consultas separadas no app.
-- "expiradas" considera a expiracao lazy: status='expired' OU
-- (status='active' e ja vencida). "prestes a expirar" = ativas nos proximos
-- 15 minutos. Percentual de aquisicao = adquiridos / itens ativos da lista.
-- ----------------------------------------------------------------------------
create or replace function public.admin_dashboard_stats()
returns table (
  gifts_total integer,
  gifts_available integer,
  gifts_reserved integer,
  gifts_acquired integer,
  gifts_inactive integer,
  acquisition_rate numeric,
  reservations_active integer,
  reservations_expiring_soon integer,
  reservations_expired integer
)
language plpgsql
security definer
stable
set search_path = public
as $$
declare
  v_available integer;
  v_reserved integer;
  v_acquired integer;
  v_inactive integer;
  v_total integer;
  v_list integer;
begin
  if not public.is_admin() then
    raise exception 'Acesso restrito a administradores.' using errcode = 'P0001';
  end if;

  select
    count(*) filter (where is_active and status = 'available'),
    count(*) filter (where is_active and status = 'reserved'),
    count(*) filter (where is_active and status = 'acquired'),
    count(*) filter (where not is_active or status = 'inactive'),
    count(*)
  into v_available, v_reserved, v_acquired, v_inactive, v_total
  from public.gifts;

  v_list := v_available + v_reserved + v_acquired;

  return query
  select
    v_total,
    v_available,
    v_reserved,
    v_acquired,
    v_inactive,
    case when v_list = 0 then 0
         else round(v_acquired * 100.0 / v_list, 1) end,
    (select count(*)::int from public.reservations
       where status = 'active' and expires_at > now()),
    (select count(*)::int from public.reservations
       where status = 'active'
         and expires_at > now()
         and expires_at <= now() + interval '15 minutes'),
    (select count(*)::int from public.reservations
       where status = 'expired'
          or (status = 'active' and expires_at <= now()));
end;
$$;

-- ----------------------------------------------------------------------------
-- admin_confirm_reservation: confirma a aquisicao a partir do ID da reserva.
-- So aceita reservas ativas; impede transicoes invalidas.
-- ----------------------------------------------------------------------------
create or replace function public.admin_confirm_reservation(p_reservation_id uuid)
returns table (gift_id uuid, status public.reservation_status)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_res public.reservations%rowtype;
begin
  if not public.is_admin() then
    raise exception 'Acesso restrito a administradores.' using errcode = 'P0001';
  end if;

  select * into v_res from public.reservations
  where id = p_reservation_id for update;
  if not found then
    raise exception 'Reserva nao encontrada.' using errcode = 'P0002';
  end if;

  perform 1 from public.gifts where id = v_res.gift_id for update;

  if v_res.status <> 'active' then
    raise exception 'Somente reservas ativas podem ser confirmadas.'
      using errcode = 'P0009';
  end if;

  update public.reservations
  set status = 'confirmed', confirmed_at = now()
  where id = v_res.id;

  update public.gifts set status = 'acquired' where id = v_res.gift_id;

  return query select v_res.gift_id, 'confirmed'::public.reservation_status;
end;
$$;

-- ----------------------------------------------------------------------------
-- admin_cancel_reservation: cancela uma reserva ativa e libera o presente.
-- Impede cancelar reserva ja confirmada (presente adquirido).
-- ----------------------------------------------------------------------------
create or replace function public.admin_cancel_reservation(p_reservation_id uuid)
returns table (gift_id uuid, status public.reservation_status)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_res public.reservations%rowtype;
begin
  if not public.is_admin() then
    raise exception 'Acesso restrito a administradores.' using errcode = 'P0001';
  end if;

  select * into v_res from public.reservations
  where id = p_reservation_id for update;
  if not found then
    raise exception 'Reserva nao encontrada.' using errcode = 'P0002';
  end if;

  perform 1 from public.gifts where id = v_res.gift_id for update;

  if v_res.status = 'confirmed' then
    raise exception 'Presente ja adquirido; a reserva nao pode ser cancelada.'
      using errcode = 'P0009';
  end if;
  if v_res.status <> 'active' then
    raise exception 'Somente reservas ativas podem ser canceladas.'
      using errcode = 'P0009';
  end if;

  update public.reservations
  set status = 'cancelled', cancelled_at = now()
  where id = v_res.id;

  update public.gifts set status = 'available'
  where id = v_res.gift_id and status = 'reserved';

  return query select v_res.gift_id, 'cancelled'::public.reservation_status;
end;
$$;

-- ----------------------------------------------------------------------------
-- admin_release_gift: libera um presente por ID, encerrando qualquer reserva
-- ativa (marca cancelled) e devolvendo o presente para 'available'. Util para
-- destravar presentes reservados. Nao afeta presentes ja adquiridos.
-- ----------------------------------------------------------------------------
create or replace function public.admin_release_gift(p_gift_id uuid)
returns table (gift_id uuid, status public.gift_status)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_gift public.gifts%rowtype;
begin
  if not public.is_admin() then
    raise exception 'Acesso restrito a administradores.' using errcode = 'P0001';
  end if;

  select * into v_gift from public.gifts where id = p_gift_id for update;
  if not found then
    raise exception 'Presente nao encontrado.' using errcode = 'P0002';
  end if;

  if v_gift.status = 'acquired' then
    raise exception 'Presente adquirido nao pode ser liberado por aqui.'
      using errcode = 'P0009';
  end if;

  update public.reservations
  set status = 'cancelled', cancelled_at = now()
  where gift_id = p_gift_id and status = 'active';

  update public.gifts set status = 'available'
  where id = p_gift_id and status = 'reserved';

  return query select p_gift_id, 'available'::public.gift_status;
end;
$$;

-- ----------------------------------------------------------------------------
-- Permissoes: apenas authenticated (a guarda is_admin() protege internamente).
-- ----------------------------------------------------------------------------
revoke all on function public.admin_dashboard_stats() from public;
revoke all on function public.admin_confirm_reservation(uuid) from public;
revoke all on function public.admin_cancel_reservation(uuid) from public;
revoke all on function public.admin_release_gift(uuid) from public;

grant execute on function public.admin_dashboard_stats() to authenticated;
grant execute on function public.admin_confirm_reservation(uuid) to authenticated;
grant execute on function public.admin_cancel_reservation(uuid) to authenticated;
grant execute on function public.admin_release_gift(uuid) to authenticated;
