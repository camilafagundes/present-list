# Deploy — Lista de Presentes Online

## Pré-requisitos

- Node.js 20+
- Conta [Supabase](https://supabase.com) (projeto de produção)
- Conta [Vercel](https://vercel.com) (ou outro host Next.js compatível)
- Repositório Git conectado à Vercel

---

## 1. Criar o projeto Supabase

1. Acesse [database.new](https://database.new) ou **New project** no dashboard.
2. Anote **Project URL** e **Publishable key** (Settings → API Keys).
3. **Não** copie nem use a `service_role` / secret key neste projeto.

---

## 2. Executar migrations

### Opção A — Supabase CLI (recomendado)

```bash
npx supabase link --project-ref <PROJECT_REF>
npx supabase db push
```

### Opção B — SQL Editor

Execute, **em ordem**, todos os arquivos em `supabase/migrations/` e depois `supabase/seed.sql` (opcional para dados iniciais).

Verifique:

```sql
select tablename from pg_tables where schemaname = 'public';
-- profiles, categories, gifts, reservations, site_settings
```

---

## 3. Bucket de imagens

A migration `20260713130500_storage.sql` cria o bucket `gift-images`. A migration `20260713140200_storage_policies.sql` define:

- Leitura pública das imagens
- Upload/alteração/exclusão apenas por administrador ativo

Confirme no dashboard: **Storage → gift-images** (público para leitura).

---

## 4. Auth e URLs de redirecionamento

1. **Authentication → Providers → Email**: habilite e-mail/senha.
2. **Authentication → URL Configuration**:
   - **Site URL**: `https://seu-dominio.com` (ou URL da Vercel)
   - **Redirect URLs** (adicione todas):
     - `https://seu-dominio.com/**`
     - `http://localhost:3000/**` (desenvolvimento)
3. Desabilite cadastro público se não desejar sign-ups espontâneos (MVP usa apenas admin manual).

---

## 5. Criar o primeiro administrador

Não há cadastro público de administradores.

1. **Authentication → Users → Add user** → e-mail e senha (marque como confirmado).
2. O trigger `handle_new_user` cria `profile` com `role = 'viewer'`.
3. Promova via SQL Editor:

```sql
update public.profiles p
set role = 'admin', is_active = true
from auth.users u
where u.id = p.id and u.email = 'admin@seudominio.com';
```

4. Confirme:

```sql
select p.id, u.email, p.role, p.is_active
from public.profiles p
join auth.users u on u.id = p.id
where p.role = 'admin';
```

5. Acesse `https://seu-dominio.com/admin/login`.

Para revogar: `update profiles set is_active = false where id = '...'`.

---

## 6. Variáveis de ambiente

### Local (`.env.local`)

```
NEXT_PUBLIC_SUPABASE_URL=https://xxxx.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_... ou anon key
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

### Vercel (Project Settings → Environment Variables)

| Variável | Ambiente |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Production, Preview, Development |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Production, Preview, Development |
| `NEXT_PUBLIC_SITE_URL` | Production = URL final; Preview = URL preview |

> **Nunca** adicione `service_role` / secret key.

---

## 7. Deploy na Vercel

1. Importe o repositório.
2. Framework: **Next.js** (detectado automaticamente).
3. Configure as variáveis acima.
4. Deploy → aguarde `next build`.
5. Atualize **Site URL** e **Redirect URLs** no Supabase com o domínio Vercel definitivo.
6. Atualize `NEXT_PUBLIC_SITE_URL` na Vercel se necessário e redeploy.

Build local antes do deploy:

```bash
npm run lint && npm run typecheck && npm run build
```

---

## 8. Validação pós-deploy

Checklist manual:

- [ ] `/` — catálogo carrega (presentes do seed ou cadastrados)
- [ ] Busca e filtros funcionam (URL atualiza)
- [ ] Reservar presente → modal → loja (nova aba) → `/confirmar/[token]`
- [ ] Confirmar/cancelar reserva atualiza status no catálogo
- [ ] `/admin/login` — login admin funciona
- [ ] `/admin` — dashboard com indicadores
- [ ] CRUD presentes + upload imagem
- [ ] Gestão de reservas
- [ ] Configurações do site refletem no público
- [ ] Acesso a `/admin` sem login redireciona para login
- [ ] Usuário não-admin não acessa área administrativa

Testes automatizados (CI/local):

```bash
npm test
npm run test:e2e   # requer Chromium (npx playwright install chromium)
```

---

## 9. Expiração de reservas e cron futuro

### Comportamento no MVP

A expiração é **lazy**: toda chamada a `reserve_gift` expira reservas ativas vencidas **daquele presente** antes de criar uma nova. Não há cron agendado.

Confirmação e liberação também podem ser feitas **manualmente pelo admin** em `/admin/reservas`.

### Limitação conhecida

- Visitante pode reservar **vários** presentes; o freio é expiração + ação admin.
- Sem cron, reservas expiradas de presentes que ninguém tenta reservar permanecem `active` no banco até uma nova tentativa ou ação admin.

### Fase futura — agendar `release_expired_reservations`

A função já existe (`supabase/migrations/20260713140000_reservation_functions.sql`):

```sql
select public.release_expired_reservations();
-- retorna quantas reservas foram expiradas
```

**Onde adicionar o cron:**

1. **Supabase Dashboard → Database → Extensions** — habilite `pg_cron` (plano pago) **ou**
2. **Vercel Cron** / GitHub Actions — chame uma Route Handler protegida que execute a RPC via sessão de serviço **interna** (não exponha `service_role` no cliente; use Edge Function ou pg_cron no Supabase).

Exemplo conceitual (Vercel Cron → Route Handler com validação de secret de cron, **não** service_role no browser):

```
vercel.json → cron diário → POST /api/internal/release-expired
```

Implementação detalhada fica fora do escopo do MVP; registrar em backlog.

---

## Checklist de release

- [ ] `npm run lint` sem erros
- [ ] `npm run typecheck` sem erros
- [ ] `npm test` — unitários passando
- [ ] `npm run build` com sucesso
- [ ] Migrations aplicadas em produção
- [ ] Bucket `gift-images` configurado
- [ ] Admin criado e testado
- [ ] Variáveis na Vercel + Redirect URLs no Supabase
- [ ] `.env*` fora do git
- [ ] Validação pós-deploy concluída
