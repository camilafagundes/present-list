# AGENTS.md — Lista de Presentes Online

Guia operacional para agentes de IA e pessoas que trabalham neste repositório.

## Visão geral

Aplicação web para criação e compartilhamento de listas de presentes, com
reserva de itens por convidados. Stack: **Next.js (App Router) + TypeScript +
Tailwind CSS + Supabase (@supabase/ssr)**.

## Comandos

| Ação | Comando |
| --- | --- |
| Servidor de desenvolvimento | `npm run dev` |
| Build de produção | `npm run build` |
| Servir build | `npm start` |
| Lint | `npm run lint` |
| Verificação de tipos | `npm run typecheck` |
| Testes unitários | `npm test` |
| Testes unitários (watch) | `npm run test:watch` |
| Testes end-to-end | `npm run test:e2e` |

Após qualquer alteração estrutural, execute **lint + typecheck + build** e
corrija todos os erros antes de concluir.

## Estrutura

```
app/            Rotas (App Router)
components/     Componentes de UI (mantê-los pequenos)
lib/            Utilitários e clients Supabase (client/server/proxy)
e2e/            Testes Playwright
tests/          Testes unitários (Vitest)
docs/           Documentação de arquitetura, deploy e testes
.cursor/rules/  Regras persistentes do projeto
```

## Variáveis de ambiente

Nomes padronizados (ver `.env.example`), **sem introduzir nomes conflitantes**:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (chave publicável do @supabase/ssr 0.12.x)
- `NEXT_PUBLIC_SITE_URL`

## Regras inegociáveis

- **Nunca** usar `service_role` / secret key — no navegador ou no servidor.
  Autorização vem de **RLS + funções `SECURITY DEFINER` + sessão autenticada**.
- Nunca expor segredos no código, logs ou histórico do git.
- TypeScript estrito; evitar `any` (só com justificativa documentada).
- Ler arquivos relacionados antes de alterá-los.
- Reservas de presentes usam funções **transacionais** no banco.
- Não substituir implementações reais por mocks permanentes.
- Registrar decisões de arquitetura em `docs/ARCHITECTURE.md`.
- Não avançar de etapa automaticamente; concluir e reportar.

## Decisões

Consulte `docs/ARCHITECTURE.md` para o registro completo de decisões técnicas.
