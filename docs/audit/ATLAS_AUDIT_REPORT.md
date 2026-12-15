# Auditoria técnica do Atlas

**Data:** 14/12/2026  
**Escopo:** inspeção estática do checkout `main` em `ca771ab` e das referências Git localmente disponíveis, seguida pelo adendo da etapa 1.

## Adendo — etapa 1, 14/12/2026

Node `24.24.0` e npm `11.21.3` foram fixados; dependências instaladas; lint, TypeScript, builds e testes executados. Corrigiram-se fim de linha/formatação, contratos de tipos e fixtures SQL em memória. Foi adicionada a tela `/install` e API de configuração inicial com código de uso único, HTTPS obrigatório em produção e gravação da URI MySQL/JWT secret em `~/.atlas/config.cfg` (customizável por `ATLAS_CONFIG_PATH`). A tela testa conexão, mas não aplica migrations nem cria administrador.

TypeScript, builds e testes passaram; lint passou com seis avisos de Fast Refresh em componentes UI. `npm ci` instalou 831 pacotes. `npm audit --omit=dev` apontou 20 vulnerabilidades de produção (7 críticas, 8 altas, 4 moderadas, 1 baixa). `npm audit fix` não completou: o conjunto mais recente de TanStack Start exige Vite 8, em conflito com o Vite 7 atual. Nenhuma atualização forçada/major foi aplicada; a redução desse risco exige alinhamento de versões e validação de compatibilidade.

## 1. Resumo executivo

O Atlas já é uma aplicação independente em desenvolvimento: frontend React/TanStack Start, API Express/TypeScript, persistência MySQL/MariaDB, autenticação própria, migrations SQL e testes de integração. A interface e a API contêm fluxos de cadastro/login, projetos, atividades, solicitantes, dashboard, metas e catálogos. Não há evidência suficiente para considerá-lo pronto para produção.

Bloqueadores observados:

1. **Autorização por papéis incompleta:** routers usam `requireAuth`, mas não foi encontrada checagem de papéis nas operações. Roles são carregadas e emitidas no JWT, sem enforcement de `admin`/`gestor` no servidor. Não há módulo de administração de usuários nem bootstrap seguro do primeiro administrador.
2. **Reset de senha sem entrega em produção:** fora de produção, a API retorna token/link; em produção omite ambos. Não há serviço de e-mail configurado, então o usuário não recebe o link.
3. **Proteções contra abuso/CSRF ausentes:** não há rate limit visível para login, cadastro e reset; a autenticação por cookie não usa token CSRF ou validação de origem em mutações.
4. **Migrations sem operação segura definida:** não há runner nem tabela de controle de versão. Duas migrations usam prefixo `002`; é necessário definir ordenação, tracking, falha e rollback antes de atualizar dados reais.
5. **Build e testes inconclusivos:** comandos foram tentados, mas não iniciaram pois o ambiente não tem versão Node ativa (`nvm` solicita instalação/seleção). Não se instalou runtime nem dependências.

`origin/develop` é a diferença de maior interesse fora de `main`: adiciona schema consolidado e evolução de vínculos de metas a vários projetos/atividades, junto com alterações na API e interface. Deve ser revisada antes de integração. As demais branches de funcionalidades estão substancialmente incorporadas ao histórico de `main`; refs `test` e `release/0.2.0` são antigas.

## 2. Estado real e método

- Branch atual: `main`, commit `ca771abdbdcd1137a792163957b32089aa2c1aab`, alinhada à referência local `origin/main`.
- `git status --short --branch` indicou checkout limpo.
- Inspecionados árvore, package scripts, README, rotas e módulos centrais, migrations SQL, configuração, histórico, tags e refs existentes.
- Não foi feito checkout/fetch/merge nem acesso a banco real. A etapa 1 posterior instalou dependências e alterou os arquivos indicados no adendo; não executou migrations.
- Há uma branch local (`main`) e refs remotas armazenadas no clone. Não foram atualizadas; não se pode afirmar que refletem o remoto atual.
- Nenhum servidor MySQL/MariaDB foi usado. Compatibilidade prática com versões concretas não foi validada.

## 3. Arquitetura encontrada

### Frontend

`src/routes/` usa rotas file-based do TanStack Router. `__root.tsx` e `src/routes/_authenticated/route.tsx` organizam a área autenticada; telas implementam dashboard, atividades, projetos, solicitantes, metas e catálogo. Layout em `src/components/app-layout.tsx`; estado remoto com TanStack Query; `src/integrations/api/client.ts` usa `fetch`, JSON e cookies incluídos. Há formulários com React Hook Form e Zod.

O proxy `/api` de desenvolvimento aponta para `localhost:4000` em `vite.config.ts`. Produção exige definir URL/proxy/CORS, mas não há configuração de deploy completa. A página de atividades contém modos de lista/Kanban; README anuncia drag-and-drop, mas não foi localizada dependência drag-and-drop na lista de pacotes. Confirmar a interação em execução antes de tratar esse requisito como entregue.

### Backend

`backend/src/index.ts` inicia Express. `app.ts` configura Helmet, CORS, parsers, cookie-parser, Morgan e handlers centrais. `routes/index.ts` monta endpoints; autenticação fica em `auth/`, domínio/SQL em `domain/`, pool em `db/`. SQL usa `mysql2`; validações usam Zod. A separação route/service/repository é parcial: SQL e regras estão em módulos de domínio. O handler global retorna a mensagem da exceção, com risco de revelar detalhes internos.

### Banco

Schema corrente dividido em `backend/migrations/001_init.sql`, `002_activity_events.sql`, `002_goals.sql`, `003_activity_catalogs.sql` e `004_sharing_and_project_tags.sql`. Usa InnoDB, `CHAR(36)`, `DATETIME(3)`, ENUM, JSON, FKs, índices e coluna gerada `priority_score`. Não se localizou runner, tabela de tracking, seed de administrador, triggers SQL ou plano automatizado de backup. `updated_at` usa `ON UPDATE`. `activity_events` não declara FKs para atividade/ator.

As migrations usam `USE atlas`, requerem banco/permissões e execução ordenada. A duplicidade `002_*` precisa ser resolvida. As migrations antigas do Supabase contêm `UUID`, `TIMESTAMPTZ`, `TEXT[]`, `auth.users`, `auth.uid()`, RLS, PL/pgSQL e `SECURITY DEFINER`; são PostgreSQL e não podem ser aplicadas no MySQL/MariaDB. Parecem legado de referência, não parte do caminho Express.

## 4. Inventário de funcionalidades

| Área | Evidência | Estado observado |
|---|---|---|
| Cadastro/login/logout/sessão | `backend/src/routes/auth.ts`, `backend/src/auth/*`, tela auth | bcrypt, JWT em cookie e sessão persistida; execução não verificada. |
| Papéis/usuários | `user_roles`, claims e hook frontend | Roles armazenadas, mas sem autorização por papel nas mutações; administração de usuários não identificada. |
| Reset de senha | rotas auth, `password_resets`, telas | Hash do token, expiração e revogação de sessões; falta canal de entrega em produção e rate limit. |
| Projetos/subprojetos | rota, repositório, migration e tela | CRUD e relação hierárquica presentes; política por papel/ownership incompleta. |
| Atividades | rota, repositório e tela | CRUD, status, prioridade/urgência/impacto, score, filtros, comentários e histórico presentes; validar drag-and-drop anunciado. |
| Solicitantes | rota e tela próprias | CRUD autenticado; escrita/remoção sem restrição por papel aparente. |
| Dashboard/atenção operacional | rotas e páginas dashboard/activities | Resumo e fila de atenção implementados no código; não executados. |
| Categorias e tipos | rota, domínio, migration 003 e tela | CRUD presente, protegido por login mas sem RBAC administrativo. |
| Metas | rota/domínio/tela e migration 002 | CRUD e resumo presentes; `develop` amplia vínculos. |
| GitHub | campos/URLs de repositório, issue, PR e colaboradores | Vínculo de dados/URLs; integração OAuth/API/webhook não comprovada. |
| Recuperação por e-mail | sem fornecedor/configuração de e-mail | Incompleta para produção. |
| Responsividade | Tailwind e `use-mobile.tsx` | Suporte estrutural; sem verificação em navegador. |
| Relatórios/exportação | README/documentação | Não confirmada função dedicada de exportação. |

## 5. Inventário Git

| Ref | Situação relativa a `main` | Conteúdo/avaliação |
|---|---|---|
| `main` / `origin/main` | Atual | Linha `0.2.3`, commit `ca771ab`; base auditada. |
| `origin/develop` | Não ancestral; quatro commits próprios visíveis | Schema consolidado, `003_goal_links.sql`, alterações em API/UI de metas para múltiplos vínculos. Diferença útil; validar migração e schema antes de integrar. |
| `origin/feat/#1-VincularGithubColaboradores` | Funcionalidade integrada à linha de releases | Campos e colaboradores de repositório; não prova integração com API remota GitHub. Ref antiga. |
| `origin/feat/#3-atenctionOperational` | Integrada à linha de releases | Fila de atenção/métricas; presente no código. |
| `origin/feature/#4-fcategoriaCRUD` | Integrada à linha de releases | CRUD de categorias/tipos; presente. “Autenticado” não significa RBAC. |
| `origin/feature/#6-Paginametas` | Integrada à linha de releases | Página/API de metas; presente em `main`, depois ampliada em `develop`. |
| `origin/release/0.2.0` | Anterior à `main`, tag `v0.2.0` | Release antiga; menos funcionalidades. |
| `origin/test` | Ref antiga associada a `0.1.2` | Não aparenta conter versão mais completa. |

Tags locais: `v0.1.0`–`v0.1.3` e `v0.2.0`–`v0.2.3`. `git stash list` vazio. Nenhuma branch local adicional. O filtro textual de commits não identificou revert; isso não prova ausência de reversões. Sem fetch, refs remotas podem estar desatualizadas.

## 6. Funcionalidade fora de main

`origin/develop` é a diferença ainda não incorporada com potencial funcional:

- `backend/schema.sql` (226 linhas na comparação) consolida schema.
- `backend/migrations/003_goal_links.sql` acrescenta vínculos para metas.
- `backend/src/domain/goals.ts`, `src/integrations/api/goals.ts` e `src/routes/_authenticated/goals.tsx` alteram consultas, contrato e interface para múltiplos projetos/atividades.

Não integrar sem revisão: comparar schema consolidado com migrations incrementais, constraints e dados existentes. `main` já tem `002_goals.sql`; a estratégia de upgrade não está documentada.

## 7. Problemas técnicos e segurança

### Bloqueadores

- **RBAC (E):** `requireAuth` valida token/sessão, mas routers de CRUD o usam como proteção suficiente. Não se encontrou middleware que compare `admin`/`gestor` a uma matriz de ações. Usuário autenticado pode tentar exclusões, escrita de catálogos e operações em metas/projetos/atividades. Definir e impor permissões no servidor.
- **Primeiro admin/gestão de usuários (E):** registro atribui `usuario`; não há fluxo operacional seguro para primeiro administrador, convite, troca de papel ou gestão de usuários.
- **Reset em produção (E):** token/link retornam somente fora de produção; não há envio configurado. O fluxo é impraticável para usuário final em produção. Manter respostas genéricas de usuário existente/inexistente, acrescentando rate limit e expurgo de tokens expirados.
- **Rate limiting (E):** não localizado no `app.ts`; login, cadastro e reset ficam expostos a tentativas automatizadas.
- **CSRF (E):** cookie de sessão acompanha chamadas `credentials: include`; métodos mutáveis não validam token CSRF ou origem. `SameSite=Lax` ajuda, mas não substitui defesa explícita para produção.

### Outros riscos

- **Credenciais/sessões:** senha usa bcrypt com 12 rounds; cookie `httpOnly`, `Secure` em produção e `SameSite=Lax`; sessão revogável no DB. `JWT_SECRET` é opcional no schema e falha apenas ao assinar/verificar; validar no startup em produção. Claims de role no token podem ficar antigas até novo login. TTL não é validado estritamente e valores desconhecidos caem em sete dias.
- **CORS/proxy:** produção depende de `CORS_ORIGIN`; `trust proxy` é fixado em 1. Documentar proxy confiável e origens com credenciais.
- **Erros:** `error-handler.ts` devolve mensagem de exceção; resposta 500 pode expor detalhes SQL/configuração. Mensagem genérica ao cliente e logging seguro no servidor.
- **Cadastro:** criação pública sem política documentada de convite/fechamento/verificação de e-mail. Não há elevação de role na UI comprovada, mas API deve impedir.
- **SQL injection:** queries parametrizadas observadas reduzem risco; revisão estática não prova ausência em todos os caminhos, sobretudo filtros/ordenações dinâmicos.
- **XSS:** React escapa texto por padrão; revisar URLs externas e HTML bruto. Não declarar verificação completa.
- **Segredos:** `.env` e `backend/.env` são ignorados e há `backend/.env.example`. Histórico Git não foi submetido a scanner; nenhum segredo foi impresso ou usado.
- **Banco:** privilégios mínimos do usuário de runtime não documentados; faltam FKs em `activity_events`, backup/restore testado e política de migrations reversíveis.
- **Readiness:** `DATABASE_URL` é opcional; a API pode iniciar sem banco e retornar 503 em rotas. Separar liveness de readiness e exigir config de produção no startup.

### Dependências Lovable/Supabase

O backend atual usa Express/MySQL, sem uso visível de `auth.uid()` ou RLS no fluxo ativo. Resíduos encontrados: `.lovable/project.json`, `supabase/config.toml`, migrations PostgreSQL, dependência `@lovable.dev/vite-tanstack-config` e comentários no `vite.config.ts`. O Lovable permanece no tooling do Vite, portanto não se deve afirmar que toda dependência foi removida. Supabase migrations são material legado incompatível com MySQL, útil para comparar políticas/modelo antigo.

## 8. Continuidade e produção

Para rodar localmente são necessários Node compatível, instalação, criação do banco, execução SQL ordenada, configuração de `backend/.env`, API e frontend. O roteiro não foi validado ponta a ponta. Não existe seed de admin. Gestão de usuários não foi identificada. A API é tecnicamente implantável em VPS Linux com Node e MySQL/MariaDB, mas faltam artefato de deploy, serviço/process manager, TLS/reverse proxy, configuração SSR, health/readiness, backup validado, procedimento de upgrade, monitoramento e recuperação.

Atualização sem perda exige migrations versionadas, backup prévio, teste de restore e compatibilidade. Nenhum procedimento foi comprovado. A escolha de MySQL/MariaDB deve ser fixada em versão concreta e testada com o schema e as queries.

## 9. Testes e comandos

Scripts identificados em `package.json`: lint, build frontend, build backend, typecheck frontend/backend, testes, dev/preview/start, release e formatação. Na auditoria inicial, os comandos não iniciaram por falta de Node ativo; na etapa 1, todos foram executados com o runtime fixado. Os testes usam pool em memória e não substituem validação contra MySQL/MariaDB real.

Fixar versão Node (`.nvmrc`/`engines`) e escolher lockfile/gestor são próximos passos, não alterações desta auditoria.

## 10. Classificação resumida

### A — Essencial

- `src/routes/`, `src/integrations/api/`, `src/hooks/use-auth.ts`, `src/components/app-layout.tsx`: interface e API client.
- `backend/src/app.ts`, `index.ts`, `routes/`, `domain/`, `auth/`, `middleware/`, `db/`: serviço, domínio e persistência.
- `backend/migrations/*.sql`: schema corrente.
- `package.json`, lockfile adotado, `vite.config.ts`, tsconfigs e ESLint: build/dev.

### B — Útil

- `backend/tests/integration.test.ts` e `tests/support/in-memory-pool.ts`: testes de contratos auth/CRUD/dashboard/reset; não verificam compatibilidade SQL real.
- `docs/backend/`, `docs/migration/`, `docs/issues/`, `CHANGELOG.md`: decisões e histórico, exigem alinhamento.
- `src/components/ui/`, `backend/src/domain/operational.ts`: UI compartilhada, atenção operacional, comentários e eventos.

### C — Legado aproveitável

- `supabase/config.toml`, `supabase/migrations/`: comparar esquema e regras antigas; não executar em MySQL.
- `.lovable/project.json`, tooling Vite Lovable: preservar até confirmar dependência de workflow.
- `README.md` e `docs/migration/express-mysql-plan.md`: contexto útil, mas contêm informações desatualizadas sobre RLS, reset, sessão e estado da migração.

### D — Candidato à remoção futura

- `src/lib/api/example.functions.ts`: aparência de scaffold; confirmar imports e convenções.
- `.lovable/` e `supabase/`: possíveis arquivos legados; confirmar uso de tooling/histórico antes de arquivar/remover.
- `bun.lock`/`bunfig.toml` junto com `package-lock.json`: potencial duplicidade de gestores; verificar CI e adotar um padrão.
- Componentes UI sem import óbvio: não remover sem grafo de imports/runtime; shadcn mantém componentes disponíveis por convenção.

### E — Problema crítico

- RBAC real, administração e bootstrap de admin ausentes/incompletos.
- Reset sem entrega em produção, rate limit e defesa CSRF ausentes.
- Migrations sem tracking/runner e prefixo duplicado; backup/restore não documentados.
- Estado compilável da revisão desconhecido por falta de Node ativo.
- Handler de erro pode expor mensagem interna.

## 11. Roadmap recomendado

`[OBRIGATÓRIO]` marca requisito para uso seguro/operável; `[OPCIONAL]` marca melhoria.

### Fase 1 — Estabilização e correções críticas

1. `[OBRIGATÓRIO, bloqueador]` Fixar Node e reproduzir instalação, lint, tipos, builds e testes.
2. `[OBRIGATÓRIO, bloqueador]` Definir matriz de permissões e impor RBAC server-side, com testes negativos por papel.
3. `[OBRIGATÓRIO, bloqueador]` Criar bootstrap seguro do primeiro admin e gestão de usuários; impedir elevação no cadastro.
4. `[OBRIGATÓRIO, bloqueador]` Entregar reset por canal confiável, token único/curto, respostas genéricas, rate limit e revogação.
5. `[OBRIGATÓRIO, alto]` Implementar proteção CSRF/origin para mutações e rate limit.
6. `[OBRIGATÓRIO, alto]` Ocultar erros internos em produção e validar config obrigatória/readiness.

### Fase 2 — Limpeza controlada e organização

1. `[OBRIGATÓRIO]` Resolver prefixo duplicado e adotar migrations com tracking, ordem, lock e política de rollback.
2. `[OBRIGATÓRIO]` Definir gestor/lockfile e ambiente reproduzível.
3. `[OPCIONAL]` Arquivar/remover resíduos Lovable/Supabase após confirmar ausência de uso em workflows e migração.
4. `[OPCIONAL]` Remover exemplos/componentes só após análise de referências e runtime.

### Fase 3 — Consolidação da arquitetura

1. `[OBRIGATÓRIO]` Documentar contratos API, validação, erros, paginação, transações e ownership.
2. `[OBRIGATÓRIO]` Revisar `origin/develop`; escolher modelo de vínculos de metas e criar upgrade testado.
3. `[OPCIONAL]` Separar controllers/services/repositories onde reduzir acoplamento e facilitar testes.
4. `[OBRIGATÓRIO]` Confirmar cache/invalidação, erros, acessibilidade e responsividade nos fluxos reais.

### Fase 4 — Segurança e autenticação

1. `[OBRIGATÓRIO]` Validar cookies, TLS, CORS, proxy confiável, segredos e rotação.
2. `[OBRIGATÓRIO]` Definir cadastro/convites, verificação, reset, rate limit, CSRF e auditoria administrativa.
3. `[OBRIGATÓRIO]` Aplicar privilégios SQL mínimos, retenção/expurgo e varredura de segredos no histórico.
4. `[OPCIONAL]` OAuth Google se houver requisito confirmado.

### Fase 5 — Testes e confiabilidade

1. `[OBRIGATÓRIO]` CI com lint, TypeScript, builds e testes usando MySQL/MariaDB alvo.
2. `[OBRIGATÓRIO]` Cobrir RBAC, ownership, reset, CSRF, filtros, migrations do zero e upgrades com dados.
3. `[OBRIGATÓRIO]` E2E de admin, login, projeto, atividade/Kanban, dashboard, reset e expiração.
4. `[OPCIONAL]` Testes de carga e acessibilidade automatizados.

### Fase 6 — Funcionalidades e melhorias

1. `[OBRIGATÓRIO para o produto descrito]` Administração de usuários e primeiro admin.
2. `[OBRIGATÓRIO para operação]` Entregar reset por e-mail ou retirar/documentar o fluxo até existir canal.
3. `[OBRIGATÓRIO para as alegações da UI]` Confirmar drag-and-drop, filtros, métricas e relatórios; alinhar README.
4. `[OPCIONAL]` Integração GitHub real, OAuth Google e exportação de relatórios.

### Fase 7 — Deploy e documentação de produção

1. `[OBRIGATÓRIO]` Documentar instalação Linux, segredos, TLS/proxy, serviço Node, atualização e health checks.
2. `[OBRIGATÓRIO]` Automatizar backup e testar restore; definir retenção, RPO/RTO e monitoramento.
3. `[OBRIGATÓRIO]` Validar deploy e upgrade em staging com a versão de banco alvo.
4. `[OPCIONAL]` Containerização/pipeline se simplificarem operação.

## Conclusão

O Atlas já tem base independente significativa e o caminho Express/HTTP não depende operacionalmente de Supabase. Persistência e deploy estão parcialmente preparados, mas autorização, gestão de usuários, recuperação em produção e operação das migrations impedem recomendação de produção. A primeira prioridade é tornar builds/testes reproduzíveis e fechar controles críticos. `origin/develop` merece revisão pela evolução concreta do modelo de metas.

## Adendo — Etapa 3 (15/12/2026)

Este adendo atualiza as recomendações acima com o estado observado na branch `develop` em 15/12/2026:

- A branch atual é `develop` (`3cb3225`); não há ref local `origin/develop`. `main...develop` inclui as mudanças anteriores de instalação, migrations e segurança. A revisão desta etapa não integrou branches nem alterou `main`.
- Os nomes ativos de migrations agora têm prefixos sequenciais únicos de `001` a `006`. O runner conhece os nomes antigos `002_goals.sql`, `003_activity_catalogs.sql`, `004_sharing_and_project_tags.sql` e `005_user_security.sql` ao consultar o ledger. Bancos que já as aplicaram não devem executá-las novamente após a renomeação.
- npm `11.21.3` e Node `24.24.0` são a configuração suportada. `package-lock.json` é o único lockfile e `.npmrc` ativa `engine-strict`; os arquivos de lock/configuração Bun foram removidos depois de confirmar que o runtime e os workflows não os referenciam. Os comandos de release documentados usam npm.
- A documentação do README e do inventário foi atualizada para refletir o padrão de dependências e os nomes compatíveis das migrations.
- A revisão de estrutura não executou suíte de testes nem aplicou migrations a um banco real. A compatibilidade dos aliases deve ser coberta por validação de upgrade antes de operação em produção.
