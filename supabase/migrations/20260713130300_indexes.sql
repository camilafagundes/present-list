-- Indices de apoio a consultas do catalogo e da gestao de reservas.
-- (Os indices unicos de slug e confirmation_token ja vem das constraints.)

-- categories: ordenacao e filtro por ativo.
create index categories_display_order_idx on public.categories (display_order);
create index categories_is_active_idx on public.categories (is_active);

-- gifts: filtros do catalogo (categoria, status, ativo) e ordenacao.
create index gifts_category_id_idx on public.gifts (category_id);
create index gifts_status_idx on public.gifts (status);
create index gifts_is_active_idx on public.gifts (is_active);
create index gifts_display_order_idx on public.gifts (display_order);

-- reservations: acesso por presente, status e varredura de expiracao.
create index reservations_gift_id_idx on public.reservations (gift_id);
create index reservations_status_idx on public.reservations (status);
create index reservations_expires_at_idx on public.reservations (expires_at);

-- ============================================================================
-- CONCORRENCIA (obrigatorio): no maximo UMA reserva ativa por presente.
-- Este indice unico parcial e a FONTE DA VERDADE contra reserva dupla.
-- Duas transacoes concorrentes que tentem reservar o mesmo presente resultam
-- em UMA vitoria e UMA violacao de unicidade (nao confiar so em gifts.status).
-- ============================================================================
create unique index reservations_one_active_per_gift
  on public.reservations (gift_id)
  where status = 'active';
