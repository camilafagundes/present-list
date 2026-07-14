-- Extensoes necessarias para o projeto.
-- pgcrypto: gen_random_bytes / gen_random_uuid (tokens nao previsiveis, PKs).
-- Instalada no schema dedicado "extensions" (padrao Supabase).
create schema if not exists extensions;

create extension if not exists pgcrypto with schema extensions;

-- Observacao: no PostgreSQL 17 gen_random_uuid() ja faz parte do core
-- (pg_catalog); pgcrypto e mantida para gen_random_bytes e usos futuros.
