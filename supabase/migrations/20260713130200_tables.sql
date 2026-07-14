-- Tabelas do dominio. RLS e habilitada aqui; as POLICIES ficam para a etapa de
-- seguranca (Prompt 4). Sem RLS policy, o acesso via roles anon/authenticated
-- fica negado por padrao (fail-safe).

-- profiles: espelha auth.users e guarda o papel administrativo.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  role public.user_role not null default 'viewer',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- categories: categorias do catalogo.
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  display_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- gifts: presentes do catalogo.
create table public.gifts (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null unique,
  description text,
  image_path text,
  purchase_url text not null,
  estimated_price numeric(12, 2),
  category_id uuid references public.categories (id),
  status public.gift_status not null default 'available',
  display_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Validacao de preco: nunca negativo (nulo e permitido = sem estimativa).
  constraint gifts_estimated_price_non_negative
    check (estimated_price is null or estimated_price >= 0)
);

-- reservations: reservas temporarias feitas por convidados.
-- Contem PII (nome/email/telefone) -> nunca exposta publicamente.
create table public.reservations (
  id uuid primary key default gen_random_uuid(),
  gift_id uuid not null references public.gifts (id),
  guest_name text,
  guest_email text,
  guest_phone text,
  status public.reservation_status not null default 'active',
  -- Token nao previsivel (uuid v4 aleatorio) usado em confirmacao/cancelamento.
  confirmation_token uuid not null unique default gen_random_uuid(),
  reserved_at timestamptz not null default now(),
  expires_at timestamptz not null,
  redirected_at timestamptz,
  confirmed_at timestamptz,
  cancelled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- site_settings: configuracao unica do site (singleton, ver trigger adiante).
-- MVP: coleta de dados do visitante fixada em apenas nome (opcional).
-- Nao criar flags collect_* / require_*.
create table public.site_settings (
  id uuid primary key default gen_random_uuid(),
  site_title text,
  introduction text,
  reservation_minutes integer,
  show_prices boolean,
  show_acquired_gifts boolean,
  privacy_notice text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- Validacao: janela de reserva positiva (nulo permitido = usa padrao da app).
  constraint site_settings_reservation_minutes_positive
    check (reservation_minutes is null or reservation_minutes > 0)
);

-- Habilita (e forca) RLS em todas as tabelas. As policies vem no Prompt 4.
alter table public.profiles      enable row level security;
alter table public.categories    enable row level security;
alter table public.gifts         enable row level security;
alter table public.reservations  enable row level security;
alter table public.site_settings enable row level security;
