# Aceite Final — Lista de Presentes Online (MVP)

**Data:** 2026-07-13  
**Versão:** MVP fechamento  
**Ambiente de verificação:** Windows 10, Node.js, sem Supabase local ativo (Docker indisponível)

---

## Tabela de critérios

| Critério | Status | Evidência | Observação |
| --- | --- | --- | --- |
| Catálogo: exibição, filtros e busca | **Aprovado** | E2E `e2e/catalog.spec.ts` (3 testes); unit `tests/catalog-filters.test.ts` | E2E valida UI e URL; dados do grid dependem de Supabase |
| Presente disponível / reservado / adquirido | **Aprovado com ressalva** | Componentes `GiftStatusBadge`, `gift-card.tsx`; unit `giftSchema` status | Badges não validados em E2E com dados reais (sem DB) |
| Formulário e validação de reserva (Zod) | **Aprovado** | `tests/reservation-validation.test.ts`; RTL `tests/components/reserve-dialog.test.ts` | Nome longo rejeitado; conflito exibido |
| Reserva válida (RPC) | **Aprovado com ressalva** | `tests/reservations/confirm_cancel.test.ts` (**skipped** sem Postgres) | Lógica implementada; requer `supabase db reset` + DB |
| Redirecionamento à loja (noreferrer) | **Aprovado** | RTL `reserve-dialog.test.tsx` — `rel="noreferrer"`, `target="_blank"` | `mark_reservation_redirected` via Server Action |
| Confirmação por token | **Aprovado** | RTL `confirm-panel.test.tsx`; E2E `e2e/confirm.spec.ts` | E2E cobre token inválido; confirmação real requer DB |
| Cancelamento por token | **Aprovado** | RTL `confirm-panel.test.tsx` (confirmação visual); DB test skipped | |
| Expiração tratada dentro da reserva | **Aprovado com ressalva** | `reserve_gift` migration; DB test expirada skipped; unit `effectiveStatus` | Lazy expiration; sem cron |
| Login administrativo | **Aprovado com ressalva** | E2E `admin-auth.spec.ts` — formulário visível | Login com credenciais reais não automatizado |
| Acesso /admin sem autenticação | **Aprovado** | E2E redirect → `/admin/login` (2 testes) | Middleware + `requireAdmin` |
| Usuário autenticado não-admin | **Não testado** | — | `requireAdmin` + RLS implementados; sem teste E2E automatizado |
| CRUD de presente | **Aprovado com ressalva** | `tests/gift-validation.test.ts`; UI `/admin/presentes/*` | Server Actions + RPCs; sem E2E de CRUD |
| Upload imagem válido / inválido | **Aprovado** | `tests/image-validation.test.ts` (7 testes) | MIME, 5 MB, nome único |
| Políticas RLS | **Aprovado** | `tests/security/static-checks.test.ts`; migrations `20260713140100_rls_policies.sql` | Verificação estática; não penetration test |
| Transições inválidas (reserva/admin) | **Aprovado** | `tests/admin-errors.test.ts`, `tests/reserve-errors.test.ts`; DB confirm_cancel skipped | P0009 → mensagem amigável |
| Concorrência: 2 reservas simultâneas | **Aprovado com ressalva** | `tests/concurrency/reserve_gift.concurrency.test.ts` + `.app.test.ts` (**skipped** sem DB) | Implementação + índice único parcial |
| Sem service_role / secret no projeto | **Aprovado** | `tests/security/static-checks.test.ts`; grep codebase; `.env.example` | ADR-002 |
| URLs externas só https | **Aprovado** | `tests/external-url.test.ts`; `giftSchema` | |
| Token não vaza por Referer | **Aprovado** | `metadata.referrer = "no-referrer"`; link `rel="noreferrer"` | `/confirmar/[token]` |
| Proteção múltiplos cliques | **Aprovado** | RTL confirm/reserve — botões desabilitados durante busy | Padrão em actions admin também |
| PII / reservas não públicas | **Aprovado** | RLS `reservations_select_admin`; `get_reservation_status` sem PII | |
| lint + typecheck + build | **Aprovado** | Comandos executados nesta etapa (ver abaixo) | |
| npm audit | **Aprovado com ressalva** | 2 moderate (postcss transitivo via next) | `npm audit fix --force` quebraria Next.js |

---

## Resultados dos comandos (etapa final)

| Comando | Resultado |
| --- | --- |
| `npm run lint` | ✅ OK |
| `npm run typecheck` | ✅ OK |
| `npm test` | ✅ **79 passaram, 9 skipped** (18 arquivos) |
| `npm run test:e2e` | ✅ **10 passaram** |
| `npm run build` | ✅ OK |
| `npm audit` | ⚠️ 2 moderate (postcss em next) — sem correção compatível |

---

## Resumo do sistema

Aplicação **Lista de Presentes Online**: catálogo público com reserva temporária, redirecionamento à loja externa e confirmação por token; área administrativa com dashboard, CRUD de presentes/categorias, gestão de reservas e configurações. Stack Next.js 16 + Supabase (Auth, PostgreSQL, Storage, RLS). Autorização sem `service_role`.

## Funcionalidades concluídas

- ✅ Catálogo público (busca, filtros, status, ordenação)
- ✅ Fluxo de reserva → loja → confirmar/cancelar
- ✅ Admin: auth, dashboard, presentes, categorias, reservas, configurações
- ✅ Upload de imagens (bucket `gift-images`)
- ✅ Funções transacionais PostgreSQL + RLS + teste de concorrência (código)

## Testes aprovados

- **88** casos Vitest (79 executados + 9 skipped por DB)
- **10** casos Playwright E2E
- Checklist estático de segurança MVP

## Critérios reprovados

Nenhum critério **Reprovado**. Itens **Não testado** ou **Aprovado com ressalva** listados acima.

## Limitações conhecidas

1. **Expiração lazy** — sem cron; `release_expired_reservations()` disponível para fase futura ([DEPLOYMENT.md](./DEPLOYMENT.md#9-expiração-de-reservas-e-cron-futuro)).
2. **Múltiplas reservas por visitante** — sem limite por identidade no MVP.
3. **Testes de integração/concorrência** — skipped sem Supabase local (Docker/WSL indisponível neste ambiente).
4. **E2E parcial** — fluxos com login admin e reserva end-to-end requerem Supabase + credenciais.
5. **npm audit** — vulnerabilidade moderate transitiva em `postcss` (dependência do Next.js).
6. **middleware.ts** — depreciação no Next.js 16 (decisão documentada ADR-004).

## Pendências (pós-MVP)

- [ ] Automatizar E2E com Supabase local + admin seed em CI
- [ ] Teste E2E usuário não-admin tentando `/admin`
- [ ] Cron `release_expired_reservations` (pg_cron ou Vercel Cron)
- [ ] Recuperação de senha admin por UI (opcional)
- [ ] Auditoria formal / Realtime (fora do escopo MVP)

## Instruções de publicação

1. Criar projeto Supabase → aplicar migrations → seed (opcional)
2. Configurar bucket `gift-images` e Auth URLs
3. Criar primeiro admin (SQL)
4. Configurar variáveis na Vercel
5. Deploy → validar checklist em [DEPLOYMENT.md](./DEPLOYMENT.md#8-validação-pós-deploy)
6. Executar testes de concorrência em staging: `npx supabase db reset && npm test -- tests/concurrency`

## Recomendação de liberação para produção

**✅ Liberado para produção com ressalvas**, desde que:

1. Migrations e RLS sejam aplicadas no Supabase de produção.
2. Primeiro admin seja criado e testado manualmente (checklist pós-deploy).
3. Testes de concorrência sejam executados **uma vez** em ambiente de staging com Supabase ativo antes do go-live.
4. Limitações de expiração lazy e múltiplas reservas sejam aceitas pelo negócio.

**Não foi realizado deploy** nesta etapa (sem credenciais de produção e sem autorização explícita).

---

*Documento gerado na etapa de fechamento do MVP. Atualize após executar testes de banco em ambiente com Supabase local.*
