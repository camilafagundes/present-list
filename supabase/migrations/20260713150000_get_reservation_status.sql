-- ============================================================================
-- get_reservation_status: leitura publica do estado de uma reserva pelo token.
--
-- A pagina /confirmar/[token] precisa exibir o estado atual da reserva SEM
-- expor dados pessoais. RLS bloqueia SELECT direto em reservations, entao esta
-- funcao SECURITY DEFINER retorna APENAS campos nao sensiveis:
--   - status efetivo da reserva (active/confirmed/cancelled/expired);
--   - expires_at (para exibir validade);
--   - titulo e status do presente (nao sao PII).
--
-- NUNCA retorna guest_name, guest_email nem guest_phone.
--
-- Status efetivo: se a reserva esta 'active' porem ja vencida (expiracao e
-- lazy, dentro de reserve_gift), reportamos 'expired' para a UI ser honesta.
-- Token inexistente => conjunto vazio (a UI trata como link invalido).
-- ============================================================================
create or replace function public.get_reservation_status(p_token uuid)
returns table (
  status public.reservation_status,
  expires_at timestamptz,
  gift_title text,
  gift_status public.gift_status
)
language plpgsql
security definer
stable
set search_path = public
as $$
declare
  v_res public.reservations%rowtype;
  v_gift public.gifts%rowtype;
  v_status public.reservation_status;
begin
  select * into v_res
  from public.reservations
  where confirmation_token = p_token;

  if not found then
    return; -- conjunto vazio: token nao encontrado
  end if;

  select * into v_gift from public.gifts where id = v_res.gift_id;

  v_status := v_res.status;
  if v_status = 'active' and v_res.expires_at <= now() then
    v_status := 'expired';
  end if;

  return query
    select v_status, v_res.expires_at, v_gift.title, v_gift.status;
end;
$$;

revoke all on function public.get_reservation_status(uuid) from public;
grant execute on function public.get_reservation_status(uuid) to anon, authenticated;
