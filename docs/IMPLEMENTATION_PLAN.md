# Plano de Implementação — Lista de Presentes Online

> Documento de planejamento. **Nenhum código de implementação foi escrito nesta
> etapa.** Este plano cobre o MVP e delimita o que fica para fases futuras.
> Decisões relevantes são espelhadas em `docs/ARCHITECTURE.md`.

## 1. Visão geral e princípios

Aplicação de lista de presentes com duas áreas:

- **Pública** — convidados navegam no catálogo, reservam um presente
  temporariamente, são redirecionados à loja externa e depois confirmam ou
  cancelam a compra via **token**.
- **Administrativa** — dono(a) da lista faz login, gerencia presentes,
  categorias, imagens, reservas, status e configurações.

Princípios inegociáveis (ver regra `.cursor/rules/lista-presentes.mdc`):

- **Sem `service_role`/secret key** em qualquer lugar. Autorização por
  **RLS + funções `SECURITY DEFINER` + sessão autenticada**.
- **RLS habilitada em todas as tabelas.**
- **PII (e-mail/telefone de quem reserva) nunca exposta publicamente.**
- Operações sensíveis (reserva/confirmação/cancelamento) via **funções
  PostgreSQL transacionais**, não lógica solta no cliente.
- **Tokens não previsíveis** (aleatórios, alta entropia), nunca sequenciais.
- Prevenção de reserva dupla por **índice único parcial**.

### Stack (já instalada)

Next.js 16 (App Router, Turbopack) · TypeScript estrito · Tailwind ·
`@supabase/ssr` 0.12.x + `@supabase/supabase-js` · Zod · react-hook-form ·
Vitest + Testing Library · Playwright.

---

## 2. Decisão pendente crítica: `middleware.ts` vs `proxy.ts`

O template `with-supabase` foi criado sobre **Next.js 16.2.10**, versão em que o
antigo `middleware.ts` foi **renomeado para `proxy.ts`** (arquivo na raiz +
`lib/supabase/proxy.ts`). O enunciado pede **usar `middleware.ts` (NÃO
`proxy.ts`)**, o que conflita com a convenção da versão instalada.

**Opções:**

1. **Manter `proxy.ts`** (convenção nativa do Next 16). Zero atrito com o
   framework; contraria a instrução textual.
2. **Renomear para `middleware.ts`** + `lib/supabase/middleware.ts`. Atende à
   instrução, mas no Next 16 `middleware.ts` está deprecado e pode emitir aviso
   ou exigir flag de compatibilidade; risco de quebra em upgrades.
3. **Fazer downgrade** do Next para a linha 15.x (onde `middleware.ts` é o
   padrão) — muda a base já verificada (lint/typecheck/build).

**Recomendação:** confirmar com o solicitante antes de implementar. O plano
abaixo assume o objetivo funcional de "middleware de sessão que renova cookies e
protege rotas admin" e chama esse arquivo de **`middleware.ts`** conforme pedido,
registrando que, se mantivermos Next 16, o arquivo físico será `proxy.ts` com a
mesma responsabilidade. Esta decisão será fixada como ADR em
`docs/ARCHITECTURE.md` na etapa de implementação.

---

## 3. Estrutura de diretórios (alvo)

O template não usa `src/`; mantemos `app/`, `components/`, `lib/` na raiz.

```
present-list/
├─ middleware.ts                     # sessão + proteção de rotas (ver §2)
├─ app/
│  ├─ layout.tsx                      # layout raiz (tema, fontes, metadata)
│  ├─ page.tsx                        # catálogo público (home)
│  ├─ globals.css
│  ├─ (public)/                       # grupo de rotas públicas
│  │  └─ gifts/
│  │     └─ [id]/page.tsx             # detalhe do presente (opcional MVP)
│  ├─ reservations/
│  │  ├─ confirm/page.tsx             # confirmação via token (?token=)
│  │  └─ cancel/page.tsx              # cancelamento via token (?token=)
│  ├─ auth/                           # herdado do template (login etc.)
│  │  ├─ login/page.tsx
│  │  ├─ confirm/route.ts
│  │  └─ error/page.tsx
│  ├─ admin/                          # área administrativa protegida
│  │  ├─ layout.tsx                   # valida admin no servidor
│  │  ├─ page.tsx                     # dashboard
│  │  ├─ gifts/
│  │  │  ├─ page.tsx                  # lista + ações
│  │  │  ├─ new/page.tsx
│  │  │  └─ [id]/edit/page.tsx
│  │  ├─ categories/page.tsx
│  │  ├─ reservations/page.tsx
│  │  └─ settings/page.tsx
│  └─ api/                            # Route Handlers (quando necessário)
│     └─ og/route.ts                  # (opcional) imagem social
├─ components/
│  ├─ ui/                             # primitivos (herdados do template)
│  ├─ public/                         # GiftCard, GiftGrid, Filters, SearchBar...
│  └─ admin/                          # GiftForm, CategoryForm, ReservationTable...
├─ lib/
│  ├─ supabase/
│  │  ├─ client.ts                    # browser client
│  │  ├─ server.ts                    # server client (RSC/Actions/Handlers)
│  │  └─ middleware.ts                # helper updateSession (hoje proxy.ts)
│  ├─ validations/                    # schemas Zod (gift, category, reservation…)
│  ├─ auth/                           # helpers: getUser, requireAdmin
│  ├─ types/                          # tipos do domínio + tipos gerados do DB
│  └─ utils.ts
├─ supabase/
│  └─ migrations/                     # SQL versionado (schema, RLS, funções)
├─ e2e/                               # Playwright
├─ tests/                             # Vitest (unit/integração)
└─ docs/
```

---

## 4. Rotas

### Públicas
| Rota | Tipo | Descrição |
| --- | --- | --- |
| `/` | RSC | Catálogo: grid de presentes + filtros + busca (via searchParams) |
| `/gifts/[id]` | RSC | Detalhe do presente (opcional no MVP) |
| `/reservations/confirm?token=…` | RSC | Confirma a compra a partir do token |
| `/reservations/cancel?token=…` | RSC | Cancela a reserva a partir do token |

### Autenticação (herdadas do template)
| Rota | Tipo |
| --- | --- |
| `/auth/login` | login e-mail/senha |
| `/auth/confirm` | Route Handler de verificação de OTP |
| `/auth/error` | página de erro |

> Sign-up público, recuperação de senha por UI e update-password **não** fazem
> parte do MVP administrativo; o admin é criado/seedado manualmente. As páginas
> herdadas serão podadas ou ocultadas na etapa de implementação.

### Administrativas (protegidas)
| Rota | Descrição |
| --- | --- |
| `/admin` | Dashboard (contadores: presentes, reservas ativas, adquiridos) |
| `/admin/gifts` · `/new` · `/[id]/edit` | CRUD de presentes + upload de imagem |
| `/admin/categories` | CRUD de categorias |
| `/admin/reservations` | Gestão de reservas (ver, liberar, marcar adquirido) |
| `/admin/settings` | Configurações da lista (site_settings) |

---

## 5. Server Components, Client Components e Server Actions

**Padrão:** RSC por default; Client Components apenas onde há interatividade.

### Server Components (RSC)
- Catálogo (`/`) faz a leitura no servidor via server client, aplicando filtros/
  busca a partir de `searchParams`. Sem exposição de PII.
- Layout admin (`/admin/layout.tsx`) valida sessão + admin no servidor.
- Páginas de confirm/cancel leem estado e disparam a Server Action.

### Client Components
- `Filters`, `SearchBar` (atualizam a URL/searchParams).
- Formulários admin (`GiftForm`, `CategoryForm`, `SettingsForm`) com
  react-hook-form + resolver Zod.
- Botão "Reservar" (dispara Server Action, mostra estado de loading).
- Upload de imagem (interação com Supabase Storage).

### Server Actions (mutations principais)
Todas validam entrada com **Zod** e delegam a lógica sensível às funções
PostgreSQL:

- `reserveGift(giftId, guestData)` → chama RPC `reserve_gift`.
- `confirmReservation(token)` → chama RPC `confirm_reservation`.
- `cancelReservation(token)` → chama RPC `cancel_reservation`.
- Admin: `createGift`, `updateGift`, `deleteGift`, `createCategory`,
  `updateCategory`, `deleteCategory`, `updateReservationStatus`,
  `updateSiteSettings`, `uploadGiftImage`.

As Server Actions admin exigem `requireAdmin()` (revalidação no servidor) e
usam `revalidatePath` para atualizar as views após a mutação.

---

## 6. Route Handlers

Uso minimizado — preferimos Server Actions. Route Handlers apenas onde há
contrato HTTP externo:

- `app/auth/confirm/route.ts` — verificação de OTP (herdado).
- (Opcional) `app/api/og/route.ts` — imagem social dinâmica.
- Não expor endpoints de reserva/confirmação como API pública; o fluxo por token
  é feito por páginas + Server Actions para evitar superfície de ataque extra.

---

## 7. Clientes Supabase

Reutilizar os do template, com nomes de env padronizados
(`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`):

- **`lib/supabase/client.ts`** — `createBrowserClient` para Client Components
  (ex.: upload de imagem, interações autenticadas do admin).
- **`lib/supabase/server.ts`** — `createServerClient` com cookies, usado em
  RSC, Server Actions e Route Handlers. Instanciado por requisição (nunca em
  variável global — importante com Fluid compute).
- **`lib/supabase/middleware.ts`** (hoje `proxy.ts`) — `updateSession`: renova a
  sessão e redireciona rotas `/admin/*` sem usuário para `/auth/login`.

Nenhum cliente usa `service_role`. Todo acesso passa por RLS com a chave
publicável e a sessão do usuário.

---

## 8. Uso do middleware (proteção de rotas)

Responsabilidades do `middleware.ts` (§2):

1. Renovar cookies de sessão a cada request (padrão `@supabase/ssr`).
2. Ler claims (`supabase.auth.getClaims()`) sem executar código entre a criação
   do client e a leitura (evita logout aleatório).
3. Redirecionar acesso não autenticado a `/admin/*` para `/auth/login`.
4. **Não** confiar apenas no middleware para autorização: a checagem de "é
   admin" é refeita no servidor (layout admin + Server Actions) via função de
   banco `is_admin()`. Middleware é primeira barreira, não a única.

Matcher: excluir estáticos (`_next/static`, `_next/image`, favicon, imagens).

---

## 9. Modelo de dados (MVP)

Cinco tabelas. **Sem `audit_logs` no MVP.** Todas com RLS habilitada.
`enum` para status. Chaves em `uuid` (default `gen_random_uuid()`).

### 9.1 `profiles`
Espelha `auth.users`; guarda o papel administrativo.
| Coluna | Tipo | Notas |
| --- | --- | --- |
| `id` | uuid PK | = `auth.users.id` (FK, on delete cascade) |
| `email` | text | somente leitura pelo próprio/admin |
| `is_admin` | boolean | default `false`; **não** editável pelo usuário |
| `created_at` | timestamptz | default `now()` |

### 9.2 `categories`
| Coluna | Tipo | Notas |
| --- | --- | --- |
| `id` | uuid PK | |
| `name` | text | único |
| `slug` | text | único, para filtros |
| `sort_order` | int | ordenação no catálogo |
| `created_at` | timestamptz | |

### 9.3 `gifts`
| Coluna | Tipo | Notas |
| --- | --- | --- |
| `id` | uuid PK | |
| `name` | text | |
| `description` | text | |
| `image_path` | text | caminho no Storage (não URL pública fixa) |
| `estimated_value` | numeric(12,2) | valor estimado |
| `store_url` | text | link da loja externa |
| `category_id` | uuid FK → categories | on delete set null |
| `status` | enum `gift_status` | `available` / `reserved` / `purchased` |
| `sort_order` | int | |
| `created_at` / `updated_at` | timestamptz | |

`status` é derivado/gerido pelas funções (reserva muda para `reserved`,
confirmação para `purchased`), mas admin pode sobrescrever manualmente.

### 9.4 `reservations`
| Coluna | Tipo | Notas |
| --- | --- | --- |
| `id` | uuid PK | |
| `gift_id` | uuid FK → gifts | |
| `guest_name` | text | PII — não exposta publicamente |
| `guest_contact` | text | e-mail/telefone — PII |
| `token` | text | **aleatório, alta entropia**, único |
| `status` | enum `reservation_status` | `pending` / `confirmed` / `cancelled` / `expired` |
| `expires_at` | timestamptz | prazo da reserva temporária |
| `created_at` / `updated_at` | timestamptz | |

**Índice único parcial** para impedir reserva dupla ativa do mesmo presente:
```
UNIQUE (gift_id) WHERE status IN ('pending','confirmed')
```
(garante no máximo uma reserva viva por presente).

### 9.5 `site_settings`
Linha única (singleton) com configurações da lista.
| Coluna | Tipo | Notas |
| --- | --- | --- |
| `id` | int PK | fixo = 1 (constraint) |
| `title` | text | nome da lista |
| `description` | text | |
| `event_date` | date | opcional |
| `reservation_ttl_minutes` | int | prazo padrão de expiração |
| `updated_at` | timestamptz | |

### Tipos gerados
Gerar tipos TypeScript do schema (`supabase gen types`) em `lib/types/` para
tipar os clients e evitar `any`.

---

## 10. Políticas RLS (por tabela)

RLS **habilitada e forçada** em todas. Função auxiliar `is_admin()`
(`SECURITY DEFINER`) lê `profiles.is_admin` do usuário atual sem recursão de
policy.

- **`profiles`**
  - SELECT: o próprio registro; admin vê todos.
  - UPDATE: admin apenas (nunca permitir o usuário se autopromover a admin).
  - INSERT: via trigger em `auth.users` (novo usuário → profile), não pelo cliente.

- **`categories`**
  - SELECT: **público** (anon + autenticado) — dados não sensíveis.
  - INSERT/UPDATE/DELETE: apenas `is_admin()`.

- **`gifts`**
  - SELECT: **público** — porém **sem** colunas de PII (não há PII aqui).
  - INSERT/UPDATE/DELETE: apenas `is_admin()`.

- **`reservations`** (contém PII → mais restritivo)
  - SELECT: apenas `is_admin()`. **Público não lê reservas.**
  - INSERT/UPDATE/DELETE diretos: **negados** ao público. Toda escrita ocorre
    por funções `SECURITY DEFINER` (reserva/confirmação/cancelamento).
  - O público nunca consulta a tabela por token diretamente; a validação de
    token acontece dentro das funções.

- **`site_settings`**
  - SELECT: público (título/descrição/data são exibidos).
  - UPDATE: apenas `is_admin()`. INSERT/DELETE bloqueados (singleton).

**Não exposição de PII:** o catálogo mostra apenas o `status` do presente
(disponível/reservado/adquirido), nunca quem reservou. A junção presente↔reserva
para status pública usa uma **view/coluna derivada** que expõe só o status.

---

## 11. Funções PostgreSQL (transacionais)

Todas `SECURITY DEFINER`, com `search_path` fixo, validando entrada e checando
autorização explicitamente. Substituem qualquer necessidade de `service_role`.

- **`is_admin() → boolean`** — helper de autorização usado nas policies e nas
  funções admin.

- **`reserve_gift(p_gift_id uuid, p_guest_name text, p_guest_contact text)
  → record(token, expires_at)`**
  - Abre transação; **`SELECT … FOR UPDATE`** na linha do presente (lock).
  - **Trata expiração inline:** se existir reserva `pending` vencida
    (`expires_at < now()`), marca-a `expired` e libera o presente antes de
    prosseguir (dispensa cron no MVP).
  - Verifica que o presente está `available`; caso contrário, erro
    ("indisponível").
  - Gera **token aleatório** (`gen_random_bytes` → hex/base64url), calcula
    `expires_at = now() + ttl` (de `site_settings`).
  - Insere `reservations(status='pending')` e marca `gifts.status='reserved'`.
  - O **índice único parcial** é a rede de segurança final contra corrida:
    duas transações concorrentes → uma falha por violação de unicidade.
  - Retorna o token (para montar links de confirm/cancel) — nunca expõe PII de
    terceiros.

- **`confirm_reservation(p_token text) → reservation_status`**
  - Localiza reserva por token com lock; valida `pending` e não expirada.
  - Marca `reservations.status='confirmed'` e `gifts.status='purchased'`.
  - Idempotência: se já `confirmed`, retorna sucesso sem efeito colateral.

- **`cancel_reservation(p_token text) → reservation_status`**
  - Localiza por token com lock; se `pending`/`confirmed`, marca `cancelled` e
    devolve o presente a `available`.

- **`admin_set_gift_status(p_gift_id uuid, p_status gift_status)`**
  - Exige `is_admin()`. Alteração manual de status, coerente com reservas
    existentes (ex.: liberar reserva ativa ao voltar para `available`).

- **Trigger `handle_new_user`** em `auth.users` → cria `profiles` (sem admin).

> Expiração: **tratada dentro de `reserve_gift`** (lazy expiration). Cron
> agendado fica para fase futura (§14).

---

## 12. Fluxos

### 12.1 Autenticação (admin)
1. Admin acessa `/admin/*` → middleware detecta ausência de sessão → redireciona
   a `/auth/login`.
2. Login e-mail/senha (`signInWithPassword`) → cookies de sessão via
   `@supabase/ssr`.
3. `/admin/layout.tsx` (servidor) revalida sessão e chama `is_admin()`; não-admin
   é bloqueado (redirect/403) mesmo com sessão válida.
4. Logout limpa a sessão.

### 12.2 Reserva (pública)
1. Convidado clica "Reservar" num presente `available` e informa nome/contato
   (validado por Zod).
2. Server Action `reserveGift` chama RPC `reserve_gift` (transacional).
3. Sucesso → presente vira `reserved`; sistema gera **token** e links de
   confirmação/cancelamento (exibidos e/ou enviados ao convidado).
4. Convidado é **redirecionado à loja externa** (`store_url`).
5. Corrida: se dois reservam ao mesmo tempo, o índice único parcial garante que
   apenas uma reserva sobrevive; a outra recebe erro amigável.

### 12.3 Confirmação posterior (por token)
1. Convidado retorna via link `/reservations/confirm?token=…`.
2. Server Action `confirmReservation(token)` chama RPC.
3. Presente passa a **`purchased`**; catálogo reflete "ADQUIRIDO".

### 12.4 Cancelamento (por token)
1. Link `/reservations/cancel?token=…` → RPC `cancel_reservation`.
2. Reserva vira `cancelled`; presente volta a `available`.

### 12.5 Expiração
- Sem job agendado no MVP. Toda tentativa de `reserve_gift` **varre e expira**
  reservas `pending` vencidas do presente-alvo antes de reservar, liberando-o.
- Consequência: um presente com reserva vencida só é "recuperado" na próxima
  tentativa de reserva. Aceitável no MVP; cron dedicado entra em fase futura.

---

## 13. Estratégia de testes

### Unitários (Vitest)
- Schemas Zod (validação de formulários de presente/categoria/reserva).
- Helpers puros (`cn`, formatação de valor, mapeamento de status → rótulo/cor).
- Componentes de apresentação (`GiftCard`, badges de status) com Testing Library.

### Integração
- Server Actions com client Supabase apontando para um **projeto/branch de
  teste** (nunca produção). Validar mapeamento entrada→RPC e tratamento de erro.

### E2E (Playwright)
- Fluxo público: navegar catálogo → filtrar/buscar → reservar → confirmar →
  ver "ADQUIRIDO".
- Fluxo admin: login → criar presente → upload imagem → ver no catálogo.
- Cancelamento por token.

### Teste de concorrência (foco)
Objetivo: provar que **não há reserva dupla**.
- Teste de integração dispara **N chamadas paralelas** de `reserve_gift` no mesmo
  `gift_id` (ex.: `Promise.all` de 10–50 requisições).
- Asserção: **exatamente 1** sucesso; as demais falham com erro esperado
  (violação de unicidade / indisponível). Verificar no banco que existe uma única
  reserva ativa e que `gifts.status='reserved'`.
- Teste complementar: reserva sobre presente com reserva **expirada** deve
  suceder (validando a expiração lazy dentro da função).
- Rodar contra projeto Supabase de teste; medir que o índice único parcial + lock
  seguram a corrida. Documentar como reproduzir.

### Verificação obrigatória
Após mudanças estruturais: `npm run lint && npm run typecheck && npm run build`
(e a suíte relevante) — corrigir tudo antes de concluir a etapa.

---

## 14. Fora do MVP (fases futuras — não planejar agora)

- **Auditoria formal** (`audit_logs`) e trilha de eventos.
- **Realtime** (atualização automática do catálogo ao mudar status).
- **Cron agendado** de expiração (hoje: expiração lazy na função de reserva).
- **Recuperação de senha por UI** e fluxo self-service de conta.
- **Papel `viewer`** / múltiplos níveis de permissão.

---

## 15. Deploy (Vercel)

- Import do repositório na Vercel; framework Next.js autodetectado
  (`next build`, Turbopack).
- Variáveis de ambiente: `NEXT_PUBLIC_SUPABASE_URL`,
  `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_SITE_URL`. **Nenhum
  service_role.**
- Após 1º deploy: ajustar `NEXT_PUBLIC_SITE_URL` para o domínio real e cadastrar
  as **Redirect URLs** no Auth do Supabase.
- Migrations SQL (schema + RLS + funções) versionadas em `supabase/migrations/` e
  aplicadas ao projeto Supabase (SQL editor ou Supabase CLI) antes do release.
- Checklist de release em `docs/DEPLOYMENT.md`.

---

## 16. Sequência de implementação sugerida (etapas — não executar agora)

1. Migrations: enums, tabelas, índice único parcial, RLS, `is_admin()`.
2. Funções transacionais (`reserve_gift`, `confirm_reservation`,
   `cancel_reservation`, `admin_set_gift_status`) + trigger de profile.
3. Clientes/tipos e (decisão §2) middleware de sessão.
4. Catálogo público (RSC) + filtros/busca + `GiftCard`.
5. Fluxo de reserva/confirmação/cancelamento (Server Actions + páginas de token).
6. Auth admin + guarda de rotas + dashboard.
7. CRUDs admin + upload (Storage) + settings.
8. Testes (com o **teste de concorrência**) + verificação lint/typecheck/build.

> Cada etapa termina com verificação e registro de decisões em
> `docs/ARCHITECTURE.md`. **Não avançar automaticamente entre etapas.**
