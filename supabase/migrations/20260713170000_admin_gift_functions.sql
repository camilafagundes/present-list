-- ============================================================================
-- Funcoes administrativas para presentes com regras de negocio sensiveis.
-- SECURITY DEFINER + guarda public.is_admin(). Concedidas a `authenticated`.
-- Erros: P0001 acesso; P0002 nao encontrado; P0009 transicao/regra invalida.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- admin_set_gift_status: altera o status de um presente manualmente.
-- Regra: NAO permite voltar para 'available' havendo reserva ativa (a reserva
-- precisa ser tratada antes). Bloqueia o registro com FOR UPDATE.
-- ----------------------------------------------------------------------------
create or replace function public.admin_set_gift_status(
  p_gift_id uuid,
  p_status public.gift_status
)
returns table (status public.gift_status)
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

  if p_status = 'available' and exists (
    select 1 from public.reservations
    where gift_id = p_gift_id
      and status = 'active'
      and expires_at > now()
  ) then
    raise exception 'Ha reserva ativa; trate a reserva antes de tornar disponivel.'
      using errcode = 'P0009';
  end if;

  update public.gifts set status = p_status where id = p_gift_id;
  return query select p_status;
end;
$$;

-- ----------------------------------------------------------------------------
-- admin_delete_gift: exclusao com protecao de historico.
-- Se o presente possui QUALQUER reserva (historico), faz exclusao LOGICA
-- (is_active=false, status='inactive'). Sem historico, permite exclusao FISICA.
-- Retorna hard_deleted=true quando removido fisicamente.
-- ----------------------------------------------------------------------------
create or replace function public.admin_delete_gift(p_gift_id uuid)
returns table (hard_deleted boolean)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_exists boolean;
  v_has_history boolean;
begin
  if not public.is_admin() then
    raise exception 'Acesso restrito a administradores.' using errcode = 'P0001';
  end if;

  select true into v_exists from public.gifts where id = p_gift_id for update;
  if not found then
    raise exception 'Presente nao encontrado.' using errcode = 'P0002';
  end if;

  select exists (
    select 1 from public.reservations where gift_id = p_gift_id
  ) into v_has_history;

  if v_has_history then
    -- Exclusao logica: preserva o historico de reservas.
    update public.gifts
    set is_active = false, status = 'inactive'
    where id = p_gift_id;
    return query select false;
  else
    delete from public.gifts where id = p_gift_id;
    return query select true;
  end if;
end;
$$;

revoke all on function public.admin_set_gift_status(uuid, public.gift_status) from public;
revoke all on function public.admin_delete_gift(uuid) from public;

grant execute on function public.admin_set_gift_status(uuid, public.gift_status) to authenticated;
grant execute on function public.admin_delete_gift(uuid) to authenticated;
