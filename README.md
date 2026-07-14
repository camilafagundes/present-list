# Lista de Presentes Online

Aplicação web para criar e compartilhar listas de presentes (casamento, aniversário, eventos). Visitantes navegam pelo catálogo, reservam um presente temporariamente, são encaminhados à loja externa e confirmam a compra por token. Administradores gerenciam presentes, categorias, reservas e configurações.

## Funcionalidades

### Público
- Catálogo com busca, filtros (categoria, status) e ordenação
- Cartões com imagem, status (disponível / reservado / adquirido), preço opcional
- Reserva temporária com modal, validação Zod e proteção contra duplo clique
- Redirecionamento seguro à loja (`https` + `rel="noreferrer"`)
- Confirmação e cancelamento por token em `/confirmar/[token]`

### Administrativo
- Login e-mail/senha (sem cadastro público)
- Dashboard com indicadores
- CRUD de presentes (inclui upload de imagens, duplicar, arquivar, ordenar)
- CRUD de categorias
- Gestão de reservas (confirmar, cancelar, liberar)
- Configurações do site (título, prazo de reserva, preços, privacidade)

## Stack

- **Next.js 16** (App Router) + **TypeScript** + **Tailwind CSS**
- **Supabase** (Auth, PostgreSQL, Storage, RLS)
- **Zod** + **React Hook Form**
- **Vitest** + **Testing Library** + **Playwright**

## Pré-requisitos

- Node.js 20+
- [Supabase CLI](https://supabase.com/docs/guides/cli) (desenvolvimento local)
- Docker Desktop (para Supabase local)

## Instalação

```bash
git clone <repo-url>
cd present-list
npm install
cp .env.example .env.local
# Preencha .env.local (ver abaixo)
```

## Variáveis de ambiente

Copie `.env.example` para `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

> **Importante:** este projeto **não usa `service_role` / secret key**. Autorização via RLS + funções `SECURITY DEFINER` + sessão autenticada. Ver `docs/ARCHITECTURE.md`.

Para testes de integração com Postgres direto (opcional):

```env
SUPABASE_DB_URL=postgresql://postgres:postgres@127.0.0.1:54322/postgres
```

## Supabase local

```bash
npx supabase start
npx supabase db reset   # aplica migrations + seed
npx supabase status     # URL e chaves
```

Copie `API URL` e `anon`/`publishable` key para `.env.local`.

## Migrations e seed

Migrations versionadas em `supabase/migrations/`. Seed em `supabase/seed.sql` (categorias, presentes, configurações — **sem admin fictício**).

```bash
npx supabase db reset
```

## Criar o primeiro administrador

1. Supabase → **Authentication → Users → Add user** (e-mail + senha)
2. Promova o profile (SQL Editor):

```sql
update public.profiles
set role = 'admin', is_active = true
where id = '<UUID_DO_USUARIO>';
```

Detalhes em [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md).

## Executar

```bash
npm run dev      # http://localhost:3000
npm run build && npm start
```

## Testes

```bash
npm test              # Vitest (unitários + componentes)
npm run test:watch    # modo interativo
npm run test:e2e      # Playwright (sobe dev server automaticamente)
```

Testes de banco/concorrência exigem Supabase local (`npx supabase start` + `db reset`). Ver [`docs/TESTING.md`](docs/TESTING.md).

## Build e qualidade

```bash
npm run lint
npm run typecheck
npm run build
```

## Deploy

Deploy recomendado na **Vercel** com projeto Supabase em produção. Passo a passo completo em [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md).

## Limitações conhecidas (MVP)

- **Expiração lazy:** reservas expiradas são liberadas dentro de `reserve_gift` (sem cron). Para produção em escala, agendar `release_expired_reservations()` — ver `docs/DEPLOYMENT.md`.
- **Múltiplas reservas por visitante:** nada impede um visitante de reservar vários presentes; freio = expiração + ação manual do admin.
- **Sem Realtime:** atualizações via `revalidatePath` após mutações.
- **Sem recuperação de senha por UI:** admin reseta pelo painel Supabase.

## Documentação

| Documento | Conteúdo |
| --- | --- |
| [`AGENTS.md`](AGENTS.md) | Guia operacional para agentes/contribuidores |
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | Decisões técnicas (ADRs) |
| [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md) | Deploy e pós-deploy |
| [`docs/TESTING.md`](docs/TESTING.md) | Estratégia de testes |
| [`docs/FINAL_ACCEPTANCE.md`](docs/FINAL_ACCEPTANCE.md) | Aceite final do MVP |

## Licença

Projeto privado — consulte o proprietário do repositório.
