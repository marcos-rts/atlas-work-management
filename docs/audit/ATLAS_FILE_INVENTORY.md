# Inventário de arquivos do Atlas

**Referência:** `main`, commit `ca771ab` (14/12/2026). Classes A/B/C/D/E conforme o relatório principal. A ausência de referência direta não basta para sugerir remoção: rotas file-based, arquivos gerados, convenções, plugins e imports dinâmicos devem ser considerados.

| Caminho | Finalidade observada | Classe | Recomendação |
|---|---|---:|---|
| `src/routes/` | Rotas e telas de auth, dashboard, projetos, atividades, solicitantes, metas e catálogos | A | Preservar; validar build, dados, acessibilidade e documentação. |
| `src/routes/_authenticated/route.tsx` | Guarda/layout autenticado | A | Preservar; guarda frontend não substitui autorização backend. |
| `src/routes/_authenticated/activities.tsx` | Formulários, lista/Kanban, filtros e operações | A | Preservar; confirmar drag-and-drop e permissões. |
| `src/routes/_authenticated/dashboard.tsx` | Indicadores e gráficos | A | Preservar; validar métricas com dados reais. |
| `src/routes/_authenticated/projects.tsx` | CRUD e hierarquia de projetos | A | Preservar; testar integridade e acesso. |
| `src/routes/_authenticated/requesters.tsx` | Cadastro de solicitantes | A | Preservar; definir permissão de escrita/remoção. |
| `src/routes/_authenticated/goals.tsx` | Gestão de metas | A | Preservar; revisar evolução de vínculos em `origin/develop`. |
| `src/routes/_authenticated/catalogs.tsx` | Categorias e tipos | A | Preservar; aplicar RBAC administrativo. |
| `src/routes/auth.tsx`, `reset-password.tsx` | Cadastro/login e confirmação de reset | A/E | Preservar; concluir entrega de reset em produção. |
| `src/routes/__root.tsx`, `index.tsx`, `router.tsx` | Raiz, landing e roteamento | A | Preservar; verificar SSR e navegação de produção. |
| `src/routeTree.gen.ts` | Árvore gerada do TanStack Router | A, gerado | Não editar manualmente; regenerar com tooling. |
| `src/server.ts`, `src/start.ts` | Entradas SSR/TanStack Start | A | Preservar; documentar runtime e artefato de produção. |
| `src/integrations/api/` | Cliente HTTP e contratos de auth/domínio/metas/catálogos | A | Preservar; alinhar erros, URL, CSRF e tipos. |
| `src/integrations/api/setup.ts`, `src/routes/install.tsx` | API client e tela de configuração inicial do banco | A | Preservar; exige código obtido dos logs da API e HTTPS em produção; as migrations ainda ficam a cargo da operação. |
| `src/hooks/use-auth.ts` | Estado/consulta de sessão | A | Preservar; não confiar nele como autorização de API. |
| `src/components/app-layout.tsx` | Shell e navegação | A | Preservar; sincronizar menu e permissões. |
| `src/components/ui/` | Componentes Radix/shadcn | A/B | Preservar; não remover por falta de import óbvio. |
| `src/hooks/use-mobile.tsx` | Detecção de viewport | B | Manter enquanto usado no comportamento responsivo. |
| `src/lib/constants.ts`, `utils.ts`, `error-message.ts`, `error-page.ts`, `error-capture.ts`, `config.server.ts` | Constantes, utilidades, erros e config | A/B | Manter; conferir referências e exposição de erros. |
| `src/lib/api/example.functions.ts` | Arquivo de aparência scaffold/exemplo | D | Confirmar referências e convenções antes de eventual remoção. |
| `src/styles.css` | Estilos globais e tokens | A | Preservar; validar build e viewport. |
| `backend/src/index.ts`, `app.ts` | Entrada e middleware Express | A | Preservar; endurecer config, CSRF, limites e logs. |
| `backend/src/routes/` | Endpoints de auth, domínio, dashboard e health | A/E | Preservar; aplicar autorização por papel e testar. |
| `backend/src/domain/repository.ts` | SQL/operações de projetos, atividades, solicitantes e dashboard | A | Preservar; revisar ownership, transações e filtros dinâmicos. |
| `backend/src/domain/goals.ts`, `catalogs.ts`, `operational.ts` | Regras de metas, catálogos, comentários, eventos e atenção | A/B | Preservar; cobrir autorização/transações. |
| `backend/src/domain/schemas.ts`, `types.ts` | Contratos e validação Zod | A | Preservar; comparar com API do frontend. |
| `backend/src/auth/` | bcrypt, JWT, sessões e repositório de autenticação | A/E | Preservar; validar segredo no startup, reset e revogação. |
| `backend/src/middleware/auth.ts` | Verificação de token/sessão | A/E | Preservar; separar autenticação de autorização e atualizar permissões. |
| `backend/src/middleware/error-handler.ts`, `not-found.ts` | Erros e 404 | A/E | Preservar; ocultar detalhes internos em produção. |
| `backend/src/config/env.ts`, `db/pool.ts` | Ambiente e conexão MySQL | A | Preservar; exigir config de produção e documentar sem segredos. |
| `backend/src/routes/setup.ts` | Código de instalação, teste de conexão e gravação da configuração inicial | A/E | Preservar; código de uso único, HTTPS em produção e revisar migrations como etapa posterior. |
| `~/.atlas/config.cfg` (ou `ATLAS_CONFIG_PATH`) | Configuração JSON privada gravada pela tela de instalação, com DB URI e segredo JWT | A/E | Manter fora do web root, com permissões restritas; nunca versionar nem expor em endpoint. |
| `backend/tests/integration.test.ts` | Testes HTTP com pool em memória | B | Preservar e executar em CI; adicionar banco real, RBAC e segurança. |
| `backend/tests/support/in-memory-pool.ts` | Dublê do pool SQL | B | Manter com testes; não prova compatibilidade SQL real. |
| `backend/migrations/001_init.sql` | Schema inicial e autenticação | A/E | Preservar; executar após estabelecer processo versionado. |
| `backend/migrations/002_activity_events.sql` | Eventos/histórico | A | Preservar; ordem explícita pelo prefixo único. |
| `backend/migrations/003_goals.sql` | Schema de metas (antigo `002_goals.sql`) | A/E | Preservar; runner reconhece o nome legado no tracking. |
| `backend/migrations/004_activity_catalogs.sql` | Categorias e tipos (antigo `003_activity_catalogs.sql`) | A | Preservar; runner reconhece o nome legado no tracking. |
| `backend/migrations/005_sharing_and_project_tags.sql` | Tags/compartilhamento JSON (antigo `004_sharing_and_project_tags.sql`) | A | Preservar; runner reconhece o nome legado no tracking. |
| `backend/migrations/006_user_security.sql` | Estado ativo de usuários (antigo `005_user_security.sql`) | A | Preservar; runner reconhece o nome legado no tracking. |
| `backend/schema.sql` | Schema consolidado alternativo (`origin/develop`) | B | Comparar com migrations antes de qualquer uso. |
| `backend/migrations/003_goal_links.sql` | Evolução de vínculos de metas (`origin/develop`) | B | Avaliar migration de upgrade e preservação dos dados. |
| `backend/.env.example` | Exemplo de ambiente da API | B | Manter sem segredos; documentar variáveis obrigatórias. |
| `backend/tsconfig.json`, `tsconfig.json` | Compilação TS backend/frontend | A | Preservar; testar com versão Node fixada. |
| `package.json` | Scripts, dependências e release | A/E | Preservar; declarar Node/engines e separar responsabilidades. |
| `.nvmrc` | Versão Node fixada em 24.24.0 | A | Manter em sincronia com `engines` e CI. |
| `backend/tests/set-test-env.js` | Define `NODE_ENV=test` como preload multiplataforma do runner | A (testes) | Manter; o teste serializa casos porque compartilham o pool em memória. |
| `package-lock.json` | Lock npm | A | Único lockfile; `npm ci` instala a árvore reproduzível. |
| `.npmrc` | Política npm | A | `engine-strict=true` aplica as versões fixadas. |
| `vite.config.ts`, `components.json`, `eslint.config.js` | Tooling Vite/TanStack, shadcn e lint | A/C | Preservar; Lovable ainda fornece plugins do Vite. |
| `.lovable/project.json` | Metadata da origem Lovable | C/D | Confirmar uso pelo tooling antes de arquivar/remover. |
| `supabase/config.toml`, `supabase/migrations/` | Schema e config PostgreSQL/Supabase antigo | C | Referência de migração; incompatível com execução MySQL. |
| `README.md` | Setup, arquitetura e funcionalidades | B/E | Atualizar: mistura RLS legado e promessas não validadas. |
| `docs/migration/express-mysql-plan.md` | Plano/estado declarado da migração | B/E | Manter como histórico e corrigir contradições sobre reset/auth. |
| `docs/backend/` | Scaffold e contratos da API | B | Sincronizar com endpoints presentes. |
| `docs/issues/` | Backlog e decisões de produto | B | Conferir se status fechado bate com implementação. |
| `docs/release/`, `CHANGELOG.md`, `.versionrc.json`, `.standard-commitrc.json` | Processo e histórico de release | B | Preservar; confirmar política de release. |
| `.github/` | Templates e governança | B | Preservar; CI não foi identificado na árvore. |
| `.gitignore`, `.prettierignore`, `.prettierrc` | Exclusões e formatação | A/B | Preservar; conferir artefatos e env antes de publicação. |
| `docs/audit/ATLAS_AUDIT_REPORT.md` | Relatório desta inspeção | B | Atualizar após testes e fetch/revisão de refs atuais. |
| `docs/audit/ATLAS_FILE_INVENTORY.md` | Este inventário | B | Atualizar após análise de referências e decisões futuras. |

## Pastas principais

| Pasta | Escopo | Classe | Recomendação |
|---|---|---:|---|
| `.github/` | Templates e contribuição | B | Preservar; acrescentar CI reproduzível. |
| `.lovable/` | Metadata de origem | C/D | Verificar dependência de workflow antes de retirar. |
| `backend/` | API, auth, schema, testes e config | A/E | Núcleo operacional; priorizar controles e deploy. |
| `docs/` | Planos, contratos, backlog, release e auditoria | B/C | Manter e corrigir documentação conflitante. |
| `src/` | Aplicação web React/TanStack | A | Validar build e operação SSR. |
| `supabase/` | Legado PostgreSQL/RLS | C | Referência, não runtime MySQL. |

**Limite da classificação:** imports dinâmicos, rotas por arquivo, arquivos gerados, scripts, plugins e convenções de runtime impedem inferir inutilidade apenas por busca direta. Nesta etapa, somente os arquivos do gerenciador Bun foram removidos após confirmar o npm como padrão.

## Revisão da Etapa 3 (15/12/2026)

- `develop` é a branch atual (`3cb3225`) e não existe referência `origin/develop` local. A comparação disponível é `main...develop`; as mudanças de instalação, runner e segurança já estão nesta branch. Nenhuma integração com `main` foi feita.
- O prefixo repetido `002` foi removido dos nomes ativos. O runner mantém aliases para os quatro nomes anteriores no ledger `atlas_schema_migrations`, impedindo que bancos existentes reapliquem migrations não idempotentes.
- npm `11.21.3` é o único gerenciador declarado; `.nvmrc` fixa Node `24.24.0`, `.npmrc` exige respeito aos engines e `package-lock.json` é o único lockfile.
- `bun.lock` e `bunfig.toml` foram removidos após confirmar que não há workflow ou comando de runtime que os use; a configuração de release também passou a usar apenas npm.
