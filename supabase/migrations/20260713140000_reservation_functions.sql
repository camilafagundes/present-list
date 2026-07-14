-- Funcoes transacionais criticas do sistema de reservas.
-- Todas SECURITY DEFINER, search_path explicito, objetos totalmente
-- qualificados, retornando apenas o necessario. As permissoes de execucao
-- (grants/revokes) sao definidas ao final deste arquivo.

-- ============================================================================
-- reserve_gift: ATOMICA. Coracao do sistema.
--  - NAO aceita duracao do navegador: le reservation_minutes de site_settings.
--  - Bloqueia o presente com FOR UPDATE.
--  - Expira reservas ativas ja vencidas DESTE presente antes de reservar
--    (dispensa cron no MVP) e o libera.
--  - Verifica existencia, is_active e disponibilidade.
--  - Valida o nome conforme configuracao (MVP: apenas nome, opcional).
--  - Cria reserva com confirmation_token UUID e marca o presente reserved.
--  - Trata a violacao do indice unico parcial como CONFLITO de reserva.
-- ============================================================================
create or replace function public.reserve_gift(
  p_gift_id uuid,
  p_guest_name text default null
)
returns table (
  confirmation_token uuid,
  expires_at timestamptz,
  purchase_url text
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_gift public.gifts%rowtype;
  v_minutes integer;
  v_name text;
  v_token uuid;
  v_expires timestamptz;
begin
  -- 1) Bloqueia o registro do presente (serializa concorrentes neste gift).
  select * into v_gift
  from public.gifts
  where id = p_gift_id
  for update;

  if not found then
    raise exception 'Presente nao encontrado.' using errcode = 'P0002';
  end if;

  -- 2) Expira reservas ativas ja vencidas deste presente ANTES de prosseguir.
  update public.reservations
  set status = 'expired'
  where gift_id = p_gift_id
    and status = 'active'
    and expires_at <= now();

  -- 2b) Se nao restou reserva ativa e o presente estava reserved, libera-o.
  if v_gift.status = 'reserved'
     and not exists (
       select 1 from public.reservations
       where gift_id = p_gift_id and status = 'active'
     ) then
    update public.gifts set status = 'available' where id = p_gift_id;
    v_gift.status := 'available';
  end if;

  -- 3) Verifica disponibilidade.
  if not v_gift.is_active or v_gift.status = 'inactive' then
    raise exception 'Presente indisponivel.' using errcode = 'P0003';
  end if;
  if v_gift.status = 'acquired' then
    raise exception 'Presente ja foi adquirido.' using errcode = 'P0004';
  end if;
  if v_gift.status <> 'available' then
    raise exception 'Presente ja reservado.' using errcode = 'P0005';
  end if;

  -- 4) Valida o nome (MVP: opcional; normaliza vazio para NULL).
  v_name := nullif(btrim(p_guest_name), '');

  -- 5) Le a janela de reserva do servidor (nunca do cliente).
  select reservation_minutes into v_minutes
  from public.site_settings
  limit 1;
  v_minutes := coalesce(v_minutes, 60);

  v_token := gen_random_uuid();
  v_expires := now() + make_interval(mins => v_minutes);

  -- 6) Cria a reserva. O indice unico parcial (gift_id where status='active')
  --    e a garantia final: em corrida, a segunda insercao viola a unicidade.
  begin
    insert into public.reservations
      (gift_id, guest_name, status, confirmation_token, reserved_at, expires_at)
    values
      (p_gift_id, v_name, 'active', v_token, now(), v_expires);
  exception
    when unique_violation then
      raise exception 'Este presente ja possui uma reserva ativa.'
        using errcode = 'P0005';
  end;

  -- 7) Atualiza o presente para reserved.
  update public.gifts set status = 'reserved' where id = p_gift_id;

  -- 8) Retorna apenas o necessario para o fluxo publico.
  return query select v_token, v_expires, v_gift.purchase_url;
end;
$$;

-- ============================================================================
-- confirm_reservation: confirma a compra a partir do token.
-- ============================================================================
create or replace function public.confirm_reservation(p_token uuid)
returns table (
  gift_id uuid,
  status public.reservation_status
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_res public.reservations%rowtype;
begin
  -- Bloqueia a reserva pelo token.
  select * into v_res
  from public.reservations
  where confirmation_token = p_token
  for update;

  if not found then
    raise exception 'Reserva nao encontrada.' using errcode = 'P0002';
  end if;

  -- Bloqueia o presente relacionado.
  perform 1 from public.gifts where id = v_res.gift_id for update;

  -- Impede uso duplicado do token (somente reservas ativas podem confirmar).
  if v_res.status <> 'active' then
    raise exception 'Reserva nao esta ativa (token ja utilizado, cancelado ou expirado).'
      using errcode = 'P0006';
  end if;

  -- Expiracao: se vencida, expira e libera; nao confirma.
  if v_res.expires_at <= now() then
    update public.reservations set status = 'expired' where id = v_res.id;
    update public.gifts set status = 'available'
    where id = v_res.gift_id and status = 'reserved';
    raise exception 'Reserva expirada.' using errcode = 'P0007';
  end if;

  update public.reservations
  set status = 'confirmed', confirmed_at = now()
  where id = v_res.id;

  update public.gifts set status = 'acquired' where id = v_res.gift_id;

  return query select v_res.gift_id, 'confirmed'::public.reservation_status;
end;
$$;

-- ============================================================================
-- cancel_reservation: cancela uma reserva ativa a partir do token.
-- Impede cancelar presente ja adquirido (reserva confirmada).
-- ============================================================================
create or replace function public.cancel_reservation(p_token uuid)
returns table (
  gift_id uuid,
  status public.reservation_status
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_res public.reservations%rowtype;
begin
  select * into v_res
  from public.reservations
  where confirmation_token = p_token
  for update;

  if not found then
    raise exception 'Reserva nao encontrada.' using errcode = 'P0002';
  end if;

  perform 1 from public.gifts where id = v_res.gift_id for update;

  if v_res.status = 'confirmed' then
    raise exception 'Presente ja adquirido; a reserva nao pode ser cancelada.'
      using errcode = 'P0008';
  end if;

  if v_res.status <> 'active' then
    raise exception 'Reserva nao esta ativa.' using errcode = 'P0006';
  end if;

  update public.reservations
  set status = 'cancelled', cancelled_at = now()
  where id = v_res.id;

  update public.gifts set status = 'available'
  where id = v_res.gift_id and status = 'reserved';

  return query select v_res.gift_id, 'cancelled'::public.reservation_status;
end;
$$;

-- ============================================================================
-- release_expired_reservations: expira reservas ativas vencidas e libera os
-- presentes. Idempotente / segura para execucao repetida. No MVP a expiracao
-- acontece sob demanda dentro de reserve_gift; esta funcao fica disponivel
-- para uso futuro por agendamento (cron). Retorna quantas foram expiradas.
-- ============================================================================
create or replace function public.release_expired_reservations()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer;
begin
  with expired as (
    update public.reservations
    set status = 'expired'
    where status = 'active'
      and expires_at <= now()
    returning gift_id
  ),
  freed as (
    update public.gifts g
    set status = 'available'
    from (select distinct gift_id from expired) e
    where g.id = e.gift_id
      and g.status = 'reserved'
    returning g.id
  )
  select count(*) from expired into v_count;

  return v_count;
end;
$$;

-- ============================================================================
-- mark_reservation_redirected: registra o momento do redirecionamento a loja.
-- ============================================================================
create or replace function public.mark_reservation_redirected(p_token uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.reservations
  set redirected_at = now()
  where confirmation_token = p_token
    and status = 'active';

  if not found then
    raise exception 'Reserva ativa nao encontrada para o token informado.'
      using errcode = 'P0002';
  end if;
end;
$$;

-- ============================================================================
-- Permissoes de execucao: principio do minimo privilegio.
-- Revoga o EXECUTE concedido por padrao ao PUBLIC e concede apenas o necessario.
-- Fluxos publicos (anon + authenticated): reserva/confirma/cancela/redirect.
-- release_expired_reservations NAO e exposta (uso futuro por agendamento).
-- ============================================================================
revoke all on function public.reserve_gift(uuid, text) from public;
revoke all on function public.confirm_reservation(uuid) from public;
revoke all on function public.cancel_reservation(uuid) from public;
revoke all on function public.mark_reservation_redirected(uuid) from public;
revoke all on function public.release_expired_reservations() from public;

grant execute on function public.reserve_gift(uuid, text) to anon, authenticated;
grant execute on function public.confirm_reservation(uuid) to anon, authenticated;
grant execute on function public.cancel_reservation(uuid) to anon, authenticated;
grant execute on function public.mark_reservation_redirected(uuid) to anon, authenticated;
-- release_expired_reservations: sem grant a anon/authenticated.
