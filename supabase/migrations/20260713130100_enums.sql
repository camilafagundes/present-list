-- Tipos enumerados do dominio.

-- Estado de um presente no catalogo.
create type public.gift_status as enum (
  'available',
  'reserved',
  'acquired',
  'inactive'
);

-- Estado do ciclo de vida de uma reserva.
create type public.reservation_status as enum (
  'active',
  'confirmed',
  'cancelled',
  'expired'
);

-- Papel do usuario autenticado. O papel 'viewer' existe no modelo, mas nao ha
-- telas para ele no MVP.
create type public.user_role as enum (
  'admin',
  'viewer'
);
