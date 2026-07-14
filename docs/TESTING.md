# Testes — Lista de Presentes Online

## Ferramentas

| Ferramenta | Uso |
| --- | --- |
| **Vitest** + **jsdom** | Testes unitários e de componentes |
| **@testing-library/react** + **jest-dom** | Renderização e asserções de UI |
| **Playwright** | Testes end-to-end no navegador |
| **pg** (dev) | Testes de integração/concorrência direto no Postgres |

## Comandos

```bash
npm test              # Vitest — uma execução
npm run test:watch    # Vitest — modo interativo
npm run test:e2e      # Playwright — sobe dev server automaticamente
npm run lint
npm run typecheck
npm run build
```

Primeira vez com Playwright:

```bash
npx playwright install chromium
```

---

## Testes unitários (Vitest)

Configuração: `vitest.config.ts`, setup em `vitest.setup.ts`.

Padrão de arquivos: `**/*.{test,spec}.{ts,tsx}` (exceto `e2e/`).

### Cobertura por área

| Área | Arquivo(s) | O que valida |
| --- | --- | --- |
| Utilitários | `tests/utils.test.ts` | `cn()` |
| Catálogo | `tests/catalog-filters.test.ts` | `parseCatalogFilters` |
| Validação reserva | `tests/reservation-validation.test.ts` | Zod giftId/nome/token |
| URL externa | `tests/external-url.test.ts` | Apenas `https:` |
| Erros reserva | `tests/reserve-errors.test.ts` | Mapeamento SQLSTATE |
| Preço | `tests/format-currency.test.ts` | `formatCurrency` |
| Presentes | `tests/gift-validation.test.ts` | `giftSchema`, slugify |
| Categorias | `tests/category-validation.test.ts` | `categorySchema` |
| Imagens | `tests/image-validation.test.ts` | MIME, 5 MB, nome único |
| Admin | `tests/admin-errors.test.ts`, `tests/admin-settings-validation.test.ts` | Erros e settings |
| Status efetivo | `tests/reservation-effective-status.test.ts` | Expiração lazy na UI |
| Segurança estática | `tests/security/static-checks.test.ts` | RLS, search_path, sem service_role |
| Componentes | `tests/components/reserve-dialog.test.tsx` | Modal, validação, conflito, noreferrer |
| Componentes | `tests/components/confirm-panel.test.tsx` | Confirmar, cancelar com confirmação |

### Integração com banco (skip se indisponível)

Requer Supabase local (`npx supabase start` + `npx supabase db reset`):

| Arquivo | Cenário |
| --- | --- |
| `tests/concurrency/reserve_gift.concurrency.test.ts` | Concorrência via **pg** (2 conexões) |
| `tests/concurrency/reserve_gift.app.test.ts` | Concorrência via **supabase-js** (nível app) |
| `tests/reservations/confirm_cancel.test.ts` | Confirmar, cancelar, expirar, token inválido |

Variáveis opcionais:

```env
SUPABASE_DB_URL=postgresql://postgres:postgres@127.0.0.1:54322/postgres
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<chave local>
```

---

## Testes E2E (Playwright)

Configuração: `playwright.config.ts`.

- `testDir: ./e2e`
- Sobe `npm run dev` com variáveis Supabase local padrão (se `.env.local` ausente)
- `reuseExistingServer: false` — garante env correto a cada execução

### Specs

| Arquivo | Cenários |
| --- | --- |
| `e2e/home.spec.ts` | Smoke — página inicial |
| `e2e/catalog.spec.ts` | Busca, filtros, URL |
| `e2e/admin-auth.spec.ts` | Redirect sem sessão, formulário login |
| `e2e/confirm.spec.ts` | Token inválido |
| `e2e/gift-detail.spec.ts` | Slug inexistente / erro amigável |

### Limitações E2E no MVP

Fluxos que **exigem Supabase local rodando** para dados reais (reserva completa, login admin, CRUD) não estão automatizados em E2E — cobertos por testes unitários + integração com banco. Expansão futura: fixtures de seed + storageState de admin.

Relatórios: `playwright-report/`, `test-results/` (ignorados pelo git).

---

## Teste de concorrência (obrigatório)

Dois testes complementares:

1. **PostgreSQL direto** (`reserve_gift.concurrency.test.ts`) — dispara 2× `reserve_gift` em conexões separadas.
2. **Aplicação** (`reserve_gift.app.test.ts`) — mesma lógica via `supabase-js` RPC (como o fluxo público).

Resultado exigido: **1 sucesso, 1 falha, 1 reserva ativa, presente `reserved`**.

```bash
npx supabase db reset
npm test -- tests/concurrency
```

---

## Convenções

- Testar comportamento real; mocks só em testes de componentes (Server Actions).
- Não substituir implementações por mocks permanentes no código de produção.
- Rodar `lint`, `typecheck` e `build` após alterações estruturais.
- Marcar testes dependentes de infra com `describe.skipIf(!dbAvailable)`.

---

## CI sugerido

```yaml
- run: npm run lint
- run: npm run typecheck
- run: npm test
- run: npx playwright install chromium
- run: npm run test:e2e
- run: npm run build
```

Para testes de banco na CI: serviço Supabase local ou `supabase start` no job.
