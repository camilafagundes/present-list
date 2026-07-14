# Arquitetura — Lista de Presentes Online

Este documento registra as decisões técnicas do projeto. Toda decisão relevante
deve ser adicionada aqui (formato ADR leve).

## Stack

- **Next.js** (App Router) + **TypeScript** (modo estrito).
- **Tailwind CSS** para estilos.
- **Supabase** via **`@supabase/ssr` 0.12.x** para auth e acesso a dados.
- **Zod** + **react-hook-form** + **@hookform/resolvers** para formulários e
  validação.
- **Vitest** + Testing Library para testes unitários; **Playwright** para e2e.

Estrutura de pastas na raiz (`app/`, `components/`, `lib/`) conforme o template
oficial `with-supabase` — **o template não usa pasta `src/`**, então seguimos o
padrão dele. Alias de import: `@/*`.

O plano técnico completo do MVP está em
[`docs/IMPLEMENTATION_PLAN.md`](./IMPLEMENTATION_PLAN.md).

## Árvore de diretórios (alvo do MVP)

```
present-list/
├─ middleware.ts                     # sessão + proteção de rotas (ver ADR-004)
├─ app/
│  ├─ layout.tsx                      # layout raiz (tema, metadata)
│  ├─ page.tsx                        # catálogo público (home)
│  ├─ globals.css
│  ├─ gifts/[id]/page.tsx             # detalhe do presente (opcional MVP)
│  ├─ reservations/
│  │  ├─ confirm/page.tsx             # confirmação via token (?token=)
│  │  └─ cancel/page.tsx              # cancelamento via token (?token=)
│  ├─ auth/                           # login/confirm/error (template)
│  ├─ admin/                          # área protegida
│  │  ├─ layout.tsx                   # valida admin no servidor (is_admin())
│  │  ├─ page.tsx                     # dashboard
│  │  ├─ gifts/{page,new,[id]/edit}   # CRUD de presentes + upload
│  │  ├─ categories/page.tsx          # CRUD de categorias
│  │  ├─ reservations/page.tsx        # gestão de reservas
│  │  └─ settings/page.tsx            # configurações da lista
│  └─ api/                            # Route Handlers (uso mínimo)
├─ components/
│  ├─ ui/                             # primitivos (template)
│  ├─ public/                         # GiftCard, GiftGrid, Filters, SearchBar
│  └─ admin/                          # GiftForm, CategoryForm, ReservationTable
├─ lib/
│  ├─ supabase/{client,server,middleware}.ts
│  ├─ validations/                    # schemas Zod
│  ├─ auth/                           # getUser, requireAdmin
│  ├─ types/                          # tipos do domínio + gerados do DB
│  └─ utils.ts
├─ supabase/migrations/               # SQL versionado (schema, RLS, funções)
├─ e2e/                               # Playwright (inclui teste de concorrência)
├─ tests/                             # Vitest
└─ docs/                              # ARCHITECTURE, IMPLEMENTATION_PLAN, DEPLOYMENT, TESTING
```

> Estado atual: apenas o esqueleto do template existe. As pastas acima são o
> alvo do MVP e serão criadas durante a implementação.

## Modelo de dados (implementado — Etapa 3)

Estrutura do banco versionada em `supabase/migrations/` (aplicada em ordem pelo
`supabase db reset`/`db push`). Seed de desenvolvimento em `supabase/seed.sql`.

### Extensões
- `pgcrypto` (schema `extensions`) — `gen_random_bytes` e usos futuros.
  `gen_random_uuid()` é core no PostgreSQL 17.

### Enums
| Enum | Valores |
| --- | --- |
| `gift_status` | `available`, `reserved`, `acquired`, `inactive` |
| `reservation_status` | `active`, `confirmed`, `cancelled`, `expired` |
| `user_role` | `admin`, `viewer` (sem telas para `viewer` no MVP) |

### Tabelas (todas com RLS **habilitada**; policies ficam para a Etapa 4)
- **`profiles`** — `id` uuid PK → `auth.users(id)` on delete cascade;
  `full_name`; `role user_role` default `viewer`; `is_active` default `true`;
  `created_at`/`updated_at`.
- **`categories`** — `id` uuid PK; `name`; `slug` unique; `display_order`;
  `is_active`; timestamps.
- **`gifts`** — `id` uuid PK; `title`; `slug` unique; `description`;
  `image_path`; `purchase_url` not null; `estimated_price numeric(12,2)`;
  `category_id` → `categories(id)`; `status gift_status` default `available`;
  `display_order`; `is_active`; timestamps.
- **`reservations`** — `id` uuid PK; `gift_id` not null → `gifts(id)`;
  `guest_name`/`guest_email`/`guest_phone` (**PII — não exposta publicamente**);
  `status reservation_status` default `active`; `confirmation_token` uuid unique
  default `gen_random_uuid()` (**token não previsível**); `reserved_at`,
  `expires_at` not null, `redirected_at`, `confirmed_at`, `cancelled_at`;
  timestamps.
- **`site_settings`** (singleton) — `id` uuid PK; `site_title`; `introduction`;
  `reservation_minutes`; `show_prices`; `show_acquired_gifts`; `privacy_notice`;
  timestamps. MVP coleta apenas o nome do visitante (opcional); **não** há flags
  `collect_*`/`require_*`.

### Constraints de validação
- `gifts_estimated_price_non_negative`: `estimated_price is null or >= 0`.
- `site_settings_reservation_minutes_positive`: `reservation_minutes is null or > 0`.

### Índices
- Únicos por constraint: `categories.slug`, `gifts.slug`,
  `reservations.confirmation_token`.
- Apoio: `categories(display_order)`, `categories(is_active)`,
  `gifts(category_id)`, `gifts(status)`, `gifts(is_active)`,
  `gifts(display_order)`, `reservations(gift_id)`, `reservations(status)`,
  `reservations(expires_at)`.
- **Concorrência (fonte da verdade):**
  `unique (gift_id) where status = 'active'` em `reservations` — impede mais de
  uma reserva ativa por presente. Ver ADR-006.

### Funções e triggers
- `set_updated_at()` — trigger `BEFORE UPDATE` nas 5 tabelas.
- `is_admin()` — `SECURITY DEFINER`, `stable`, `search_path = public`; usada por
  policies (Etapa 4) e funções sem recursão de RLS.
- `handle_new_user()` — trigger `AFTER INSERT` em `auth.users`; cria um
  `profile` com `role = 'viewer'`.
- `enforce_site_settings_singleton()` — trigger `BEFORE INSERT` garante registro
  único em `site_settings` (sem colunas extras).

### Storage
- Bucket **`gift-images`** criado como **privado** (`public = false`),
  `file_size_limit = 5 MiB`, mime types de imagem. Policies de acesso a
  `storage.objects` ficam para a Etapa 4. Ver ADR-007.

## Funções transacionais (Etapa 4)

Todas `SECURITY DEFINER`, `search_path = public`, objetos qualificados, mínimo
privilégio, retornando só o necessário.

| Função | Assinatura | Papel | Execução concedida a |
| --- | --- | --- | --- |
| `reserve_gift` | `(p_gift_id uuid, p_guest_name text) → (confirmation_token, expires_at, purchase_url)` | Reserva atômica | `anon`, `authenticated` |
| `confirm_reservation` | `(p_token uuid) → (gift_id, status)` | Confirma compra | `anon`, `authenticated` |
| `cancel_reservation` | `(p_token uuid) → (gift_id, status)` | Cancela reserva ativa | `anon`, `authenticated` |
| `mark_reservation_redirected` | `(p_token uuid) → void` | Marca `redirected_at` | `anon`, `authenticated` |
| `release_expired_reservations` | `() → integer` | Expira/libera vencidas (cron futuro) | **nenhuma role de API** |
| `is_admin` | `() → boolean` | Autorização das policies | `anon`, `authenticated` |

`reserve_gift` **não** aceita a duração vinda do cliente: lê
`reservation_minutes` de `site_settings` (fallback 60). Expira reservas vencidas
do próprio presente antes de reservar (dispensa cron no MVP).

## Matriz de permissões (RLS — Etapa 4)

`anon` = visitante anônimo; `authenticated (viewer)` = logado sem admin;
`admin` = `authenticated` com `is_admin()` verdadeiro.

| Recurso | anon | authenticated (viewer) | admin | escrita pública |
| --- | --- | --- | --- | --- |
| `categories` | SELECT (ativas) | SELECT (ativas) | CRUD completo | — |
| `gifts` | SELECT (ativos) | SELECT (ativos) | CRUD completo | status só via funções |
| `reservations` (PII) | — | — | SELECT/INSERT/UPDATE/DELETE (gestão) | INSERT/UPDATE só via `reserve/confirm/cancel` |
| `profiles` | — | SELECT próprio | SELECT/UPDATE todos | INSERT via trigger `handle_new_user` |
| `site_settings` | SELECT | SELECT | UPDATE | — |
| Storage `gift-images` | leitura | leitura | leitura + upload/alterar/excluir | — |

Pontos-chave:
- Público **não** lê `reservations` nem `profiles`, **não** insere direto em
  `reservations`, **não** atualiza direto em `gifts`, **não** altera
  configurações. Reservas públicas só pelas funções autorizadas.
- Ninguém se autopromove a admin: `profiles` só é atualizado por admin.
- Grants de tabela concedidos ao mínimo; RLS filtra as linhas por cima.

## Proteção de concorrência

Camadas que garantem no máximo uma reserva ativa por presente:

1. **`FOR UPDATE`** no registro do presente dentro de `reserve_gift` — serializa
   tentativas concorrentes sobre o mesmo `gift_id`.
2. **Expiração inline** antes de reservar (libera presente com reserva vencida).
3. **Índice único parcial** `reservations(gift_id) where status = 'active'` — a
   **fonte da verdade**: se duas transações passarem pelas checagens, a segunda
   `INSERT` viola a unicidade. A função captura `unique_violation` e a converte
   em **conflito de reserva** (erro de negócio `P0005`), não em erro genérico.

Resultado sob corrida de duas reservas simultâneas do mesmo presente:
exatamente **uma** sucede, **uma** é rejeitada, resta **uma** reserva `active` e
o presente fica `reserved`. Verificado pelo teste
`tests/concurrency/reserve_gift.concurrency.test.ts` (duas conexões PostgreSQL
independentes disparando `reserve_gift` em paralelo).

## ADR-009 — Bucket `gift-images` com leitura pública (revisa ADR-007)

**Decisão.** Nesta etapa definiu-se **leitura pública** das imagens do catálogo:
o bucket passa a `public = true` e as escritas (`insert`/`update`/`delete` em
`storage.objects`) ficam restritas a administrador ativo via policy. Isso
substitui a decisão provisória da ADR-007 (bucket privado), que explicitamente
adiava o acesso para esta etapa.

## ADR-006 — Índice único parcial como fonte da verdade contra reserva dupla

**Decisão.** A unicidade de reserva ativa por presente é garantida pelo índice
`unique (gift_id) where status = 'active'`, e **não** pelo campo `gifts.status`.
Sob concorrência, duas transações que tentem reservar o mesmo presente resultam
em uma vitória e uma violação de unicidade (erro tratável). `gifts.status` é
projeção de exibição, não mecanismo de exclusão mútua.

## ADR-007 — Bucket `gift-images` criado privado; acesso na Etapa 4

**Decisão.** O bucket é criado agora (as telas dependerão dele), porém
**privado**: toda decisão de acesso (leitura pública via policy ou URLs
assinadas; upload restrito a admin) é definida explicitamente nas policies de
`storage.objects` na Etapa 4, mantendo a autorização concentrada nas RLS.

## ADR-008 — Reconciliação de nomenclatura do modelo

**Contexto.** O plano inicial (`IMPLEMENTATION_PLAN.md`) usou nomes tentativos
(`purchased`, `pending`). A especificação desta etapa fixou o vocabulário final.

**Decisão.** Valem os nomes implementados: `gift_status` usa **`acquired`** (não
`purchased`) e `reservation_status` usa **`active`** (não `pending`). As funções
transacionais da Etapa 5 devem seguir esse vocabulário.

## Interface pública (Etapa 6)

- **Rota `/`** (Server Components + streaming): `CatalogHeader`, `FiltersBar`
  (client) e `GiftResults` cada um em seu `Suspense`. Busca/categoria/status/
  ordenação ficam nos `searchParams` (URL como fonte de estado), permitindo SSR
  com filtros e links compartilháveis.
- **Cartões** (`GiftCard`): imagem com fallback, título (link ao detalhe),
  descrição resumida (`line-clamp-2`), categoria, preço (só quando
  `show_prices`), badge de status e CTA por status
  (Disponível → "ESCOLHER PRESENTE"; Reservado → botão desabilitado; Adquirido →
  tag destacada, não selecionável). **Nunca** exibimos quem reservou/comprou —
  o catálogo não consulta `reservations`.
- **Detalhe** `/presente/[slug]`: dados completos, `generateMetadata`,
  `not-found.tsx` e `loading.tsx`. CTA "ESCOLHER PRESENTE" encaminha à loja
  (`purchase_url`); o fluxo de reserva por token o interceptará na próxima etapa.
- **Estados**: vazio (com/sem filtros), skeletons (`loading.tsx` + fallbacks de
  Suspense), erro inline (`CatalogError`) e boundary de rota (`app/error.tsx`).
- **Tema neutro e configurável**: identidade não é fixada no código. Cores de
  status vêm de tokens CSS (`--status-available/-reserved/-acquired`) em
  `globals.css`, sobre os tokens shadcn existentes (`background`, `foreground`,
  `muted`, `primary`, etc.). Trocar de casamento/aniversário/evento é questão de
  ajustar tokens e o conteúdo de `site_settings`.
- **Acessibilidade**: HTML semântico (`header`/`main`/`ul`), `<label>` para
  todos os controles, foco visível (`focus-visible:ring`), `role="search"`/
  `aria-busy`, textos alternativos nas imagens (inclusive no fallback via
  `role="img"`/`aria-label`), botões desabilitados com `disabled` + `aria-disabled`.

## ADR-004 — `middleware.ts` vs `proxy.ts` (Next 16) — RESOLVIDA

**Contexto.** O template foi criado sobre **Next.js 16.2.10**, versão que
renomeou a convenção `middleware.ts` para **`proxy.ts`**. O produto pede
explicitamente usar `middleware.ts` (nome exato). Verificado na documentação
oficial do Next 16: `middleware.ts` está **deprecado, porém ainda funciona**
(roda no Edge, com aviso de deprecação); `middleware.ts` e `proxy.ts` **não
podem coexistir** (o build lança erro se ambos existirem).

**Decisão.** Adotar **`middleware.ts`** (nome exato solicitado) e **remover**
`proxy.ts` (raiz) e `lib/supabase/proxy.ts`. O helper de sessão passou a
`lib/supabase/middleware.ts` e o arquivo raiz `middleware.ts` exporta a função
`middleware`. O middleware faz apenas verificação **preliminar** (renova sessão
e exige sessão para `/admin`, exceto `/admin/login`); a autorização real fica em
`requireAdmin()` e nas políticas RLS.

**Consequência.** O build exibe um aviso de deprecação de `middleware`
(esperado no Next 16). Se no futuro migrarmos para `proxy.ts`, basta o codemod
`npx @next/codemod middleware-to-proxy` — atentando que `proxy.ts` roda em
Node.js (não Edge).

## Autenticação (Etapa 5)

- **Clientes Supabase separados** (`@supabase/ssr` + `@supabase/supabase-js`,
  sem `@supabase/auth-helpers-nextjs`):
  - `lib/supabase/client.ts` — navegador.
  - `lib/supabase/server.ts` — Server Components (cookies somente leitura).
  - `lib/supabase/server-action.ts` — Server Actions (cookies graváveis).
  - `lib/supabase/route-handler.ts` — Route Handlers (cookies graváveis).
  - `lib/supabase/middleware.ts` — renovação de sessão no middleware.
- **`requireAdmin()`** (`lib/auth/require-admin.ts`): `getUser()` + leitura do
  `profile`, exige `role='admin'` e `is_active=true`; redireciona para
  `/admin/login` se não autorizado. Protege o grupo `app/admin/(protected)`.
- **Rotas**: `/admin/login` (pública, formulário e-mail/senha, erros e estados
  de carregamento) e `/admin` (dashboard protegido). Logout via Server Action
  (`lib/auth/actions.ts`). Sem recuperação de senha por UI e sem cadastro
  público de admin (ver `docs/DEPLOYMENT.md`).
- **Defesa em profundidade**: middleware (preliminar) → `requireAdmin()` no
  layout/Server Actions → políticas RLS no banco.
- **cacheComponents**: acessos dinâmicos (sessão) ficam isolados em `Suspense`;
  a rota `/admin/login` faz o redirect de admin logado dentro de `Suspense`, e o
  grupo protegido roda `requireAdmin()` dentro de `Suspense` no layout.

## ADR-005 — Expiração de reservas (lazy) no MVP

**Contexto.** Reservas temporárias precisam expirar, mas cron agendado está fora
do MVP.

**Decisão.** A expiração é tratada **dentro da função transacional
`reserve_gift`**: antes de reservar, a função expira reservas `pending` vencidas
do presente-alvo e o libera. Cron dedicado fica para fase futura.

## ADR-001 — Nomenclatura das variáveis de ambiente

**Contexto.** O template `with-supabase` gera as chaves com o nome
`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (não `..._ANON_KEY`). O `@supabase/ssr`
não lê variáveis de ambiente por conta própria: `createBrowserClient(url, key)`
e `createServerClient(url, key)` recebem a URL e a chave como argumentos. Todo o
código do template (`lib/supabase/client.ts`, `server.ts`, `proxy.ts` e
`lib/utils.ts`) referencia `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.

**Decisão.** Padronizar **todo** o projeto em:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `NEXT_PUBLIC_SITE_URL`

Não introduzimos um segundo nome conflitante (ex.: manter `ANON_KEY` e
`PUBLISHABLE_KEY` simultaneamente). A "publishable key" (`sb_publishable_...`) é
a nomenclatura atual da Supabase que substitui a antiga `anon key`.

**Consequência.** `.env.example` documenta apenas esses nomes, sem valores.

## ADR-002 — Sem `service_role` em nenhum lugar

**Contexto.** A `service_role` / secret key ignora RLS e concede acesso total.
Expor essa chave (mesmo no servidor) amplia drasticamente a superfície de risco.

**Decisão.** Este projeto **não usa `service_role` nem secret key**, nem no
navegador nem no servidor. A autorização é garantida por:

1. **Row Level Security (RLS)** ativada em todas as tabelas.
2. **Funções `SECURITY DEFINER`** para operações que exigem privilégio
   controlado (executadas com regras explícitas e validação interna).
3. **Sessão autenticada** do usuário via `@supabase/ssr`.

Nenhuma variável `SUPABASE_SECRET_KEY` / `service_role` deve existir em
`.env.example`, no código ou no histórico do repositório.

**Consequência.** Operações administrativas e reservas de itens serão feitas por
funções de banco (RPC) transacionais e protegidas, nunca por bypass de RLS.

## ADR-003 — Reservas transacionais

**Contexto.** Reservar um presente é uma operação sujeita a corrida (dois
convidados reservando o mesmo item). Além disso não deve permitir alterar itens
já reservados por outra pessoa.

**Decisão.** Reservas serão implementadas por **funções transacionais** no banco
(PL/pgSQL, `SECURITY DEFINER` quando necessário), garantindo atomicidade e
verificação de disponibilidade dentro da transação. A lógica não fica apenas no
cliente.

**Status.** Planejado — ainda não implementado (setup inicial do projeto).

## ADR-009 — Fluxo público de escolha, proteção de token e limitações

**Contexto.** O visitante escolhe um presente, reserva temporariamente, é
encaminhado à loja externa e retorna para confirmar/cancelar por token.

**Decisões.**

1. **Modal acessível** (`@radix-ui/react-dialog`) aberto pelo botão "ESCOLHER
   PRESENTE" (no card e no detalhe), com foco preso, `Esc`, `aria-modal` e
   título/descrição associados.
2. **Server Actions** (`lib/reservations/actions.ts`) encapsulam as RPCs
   (`reserve_gift`, `mark_reservation_redirected`, `confirm_reservation`,
   `cancel_reservation`). A entrada é revalidada no servidor com Zod; conflitos e
   erros das funções (SQLSTATE `P00xx`) são traduzidos por `mapReserveError` em
   mensagens de negócio, sem vazar detalhes internos.
3. **Validação da URL externa no servidor**: `isSafeExternalUrl` aceita **apenas
   `https:`**. A URL da loja só é devolvida ao cliente após validação; URLs não
   validadas nunca são injetadas em redirecionamentos internos.
4. **Proteção contra vazamento de token pelo `Referer`**: o link externo usa
   `rel="noreferrer"` + `referrerPolicy="no-referrer"`, e a rota
   `/confirmar/[token]` define `metadata.referrer = "no-referrer"`
   (`<meta name="referrer" content="no-referrer">`) e `robots: noindex`. O token
   **nunca** é registrado em logs, analytics ou mensagens de erro.
5. **Redirecionamento não confirma compra**: clicar em "Acessar a loja" chama
   `mark_reservation_redirected` (apenas `redirected_at`); o presente só vira
   `acquired` quando o visitante confirma em `/confirmar/[token]`.
6. **Armazenamento mínimo**: guardamos apenas o token no `localStorage` para o
   visitante reencontrar a página de confirmação.
7. **Duplo clique**: o envio é bloqueado enquanto uma ação está em andamento.
8. **Leitura de estado sem PII**: `/confirmar/[token]` consulta a reserva pela
   função `get_reservation_status` (`SECURITY DEFINER`, `stable`), que devolve
   **apenas** status efetivo, `expires_at`, título e status do presente — nunca
   `guest_name`/`guest_email`/`guest_phone`. Reserva `active` porém vencida é
   reportada como `expired`. Conforme o status a página oferece: **ativa** (Já
   comprei / Ainda não comprei / Cancelar, com confirmação antes de cancelar);
   **confirmada** (mensagem de adquirido); **expirada**/**cancelada** (mensagem +
   link para a lista).
9. **Atualização do cartão sem Realtime**: após `confirm_reservation`/
   `cancel_reservation`, as Server Actions chamam `revalidatePath("/")` e
   `revalidatePath("/presente/[slug]", "page")` para refletir o novo status no
   catálogo e nos detalhes.

**Limitação conhecida (MVP).** Nada impede um visitante de reservar **vários**
presentes; não há vínculo de identidade nem limite por visitante. O único freio
no MVP é a **expiração** (tratada dentro de `reserve_gift`) somada à liberação
manual pelo admin. Vínculo/limite por visitante fica para fase futura.

## ADR-010 — Área administrativa protegida

**Contexto.** O admin precisa de painel, gestão de reservas e configurações,
respeitando autenticação e RLS, sem `service_role` e sem Realtime.

**Decisões.**

1. **Indicadores por função única**: `admin_dashboard_stats()` (`SECURITY
   DEFINER`, `stable`, guarda `is_admin()` no início) devolve todos os números do
   painel em uma chamada, em vez de várias consultas. "Expiradas" considera a
   expiração lazy (`status='expired'` OU `active` já vencida); "prestes a
   expirar" = ativas nos próximos 15 min; `% aquisição` = adquiridos ÷ itens
   ativos da lista.
2. **Ações administrativas transacionais**: `admin_confirm_reservation`,
   `admin_cancel_reservation` e `admin_release_gift` (`SECURITY DEFINER`, guarda
   `is_admin()`, `FOR UPDATE`) validam o estado atual e **impedem transições
   inválidas** (P0001 acesso, P0002 não encontrado, P0009 transição inválida).
   Concedidas apenas a `authenticated`; a guarda interna barra não-admins.
3. **Configurações via RLS**: a atualização de `site_settings` usa `UPDATE`
   direto (RLS restringe a admin) com validação Zod no servidor
   (`reservation_minutes` inteiro positivo, textos com limites). MVP mantém a
   coleta fixa em "só nome, opcional" — **sem flags de coleta**.
4. **Sem Realtime**: após cada ação as Server Actions chamam `revalidatePath`
   para `"/admin"`, `"/admin/reservas"`/`"/admin/configuracoes"`, `"/"` e
   `"/presente/[slug]"`, refletindo o novo status no admin e no catálogo.
5. **Autorização em camadas**: `middleware` (preliminar) + `requireAdmin()` no
   layout do grupo `(protected)` + guarda `is_admin()` nas funções + RLS.
6. **UI responsiva**: navegação lateral no desktop e drawer no celular
   (Dashboard, Presentes, Categorias, Reservas, Configurações, Sair — sem
   Auditoria no MVP), com estados de carregamento/vazio/erro e confirmação
   visual para ações críticas.

## ADR-011 — Gerenciamento de presentes, categorias e imagens

**Contexto.** O admin precisa cadastrar e organizar presentes/categorias e enviar
imagens ao bucket `gift-images`, com validação rigorosa e regras de negócio.

**Decisões.**

1. **Rotas**: `/admin/presentes` (lista paginada + pesquisa), `/admin/presentes/novo`,
   `/admin/presentes/[id]/editar`, `/admin/categorias`.
2. **Presentes** — React Hook Form + Zod (`giftSchema`) + Server Actions
   (`lib/admin/gift-actions.ts`). Campos: título, slug, descrição, categoria,
   valor, URL https, ordem, status, ativo, imagem. Ações: cadastrar, editar,
   visualizar (link ao catálogo público), duplicar, ativar/inativar, arquivar
   (`admin_set_gift_status` → `inactive`), reordenar, alterar status, excluir
   (`admin_delete_gift`: lógica se há histórico de reservas, física caso
   contrário). **Não** permite `available` com reserva ativa (validação na action
   e na RPC). Slug único (23505 → `conflict`). Categoria validada no servidor
   antes do insert/update.
3. **Categorias** — CRUD via `category-actions.ts`; ordenação por troca de
   `display_order`; exclusão bloqueada se houver presentes vinculados (`in_use`).
4. **Imagens** — upload via `uploadGiftImageAction`: MIME (`jpeg`/`png`/`webp`),
   máx. 5 MB, nome único `gifts/{uuid}.{ext}` (nunca o nome original). Substituição
   remove o arquivo antigo **somente após** salvar o presente com sucesso.
   `next/image` com `remotePatterns` do Supabase Storage; fallback com `ImageOff`.
5. **UI** — tabelas responsivas (tabela desktop / cards mobile), paginação
   (`GIFTS_PAGE_SIZE=10`), pesquisa com debounce, confirmação visual para arquivar
   e excluir. `revalidatePath` após mutações (sem Realtime).

## Estado atual

Setup inicial concluído: template, dependências, scripts, documentação, regras e
verificação (lint/typecheck/build). Banco, autenticação/admin, catálogo público,
fluxo público de escolha, área administrativa (dashboard, reservas, configurações)
e **gerenciamento de presentes, categorias e imagens** implementados.
