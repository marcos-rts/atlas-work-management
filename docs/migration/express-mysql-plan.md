# Plano de migração: Supabase/Lovable -> Express + MySQL/MariaDB

## Objetivo

Migrar o backend do Atlas para uma API própria em Express, mantendo o front em React/TanStack Start praticamente intacto, mas trocando o acesso direto ao Supabase por chamadas HTTP para um backend centralizado.

## O que muda

### Permanece
- Interface atual em React.
- Componentes visuais, layout e UX.
- Rotas do front e estrutura de navegação.

### Sai do caminho crítico
- SDK e auth do Supabase.
- Lovable Cloud como camada de autenticação.
- RLS do PostgreSQL como mecanismo principal de autorização.

### Entra
- API Express em TypeScript.
- Banco MySQL ou MariaDB.
- Autenticação própria com JWT em cookie httpOnly ou sessão equivalente.
- Middleware de autorização por papéis.
- Camada de acesso a dados com ORM ou query builder.

## Arquitetura alvo

```text
React/TanStack Start
        |
        v
   API Express
   - auth
   - RBAC
   - validação
   - logs
        |
        v
 MySQL / MariaDB
   - users
   - roles
   - profiles
   - projects
   - activities
   - requesters
   - comments
```

## Decisões técnicas recomendadas

- Express + TypeScript para manter a migração previsível.
- MySQL 8 ou MariaDB 10.6+ para compatibilidade com o modelo relacional atual.
- Coluna `JSON` para `tags`, porque o modelo atual usa array de strings no PostgreSQL.
- `priority_score` como coluna gerada ou trigger no banco, para preservar a ordenação atual do Kanban/lista.
- `DATETIME(3)` para timestamps e `CHAR(36)` ou `BINARY(16)` para UUIDs.
- JWT de acesso com refresh token armazenado e revogável.

## Estado atual

- Scaffold do backend Express criado em `backend/`.
- Healthcheck disponível em `GET /api/health` e ready-check em `GET /api/ready`.
- Base de CORS, segurança, logging e pool MySQL/MariaDB preparada.
- Auth própria com JWT e sessão persistida já tem scaffold inicial no backend.
- CRUD REST inicial de projects, requesters, activities e dashboard summary já existe no backend.
- Front já foi migrado para um client HTTP próprio; os fluxos de Google OAuth e recuperação de senha ficaram como backlog explícito e não entram neste corte.
- A entrega de GitHub/repositório e colaboradores vinculados a projetos foi concluída e documentada em `docs/issues/closed/001-github-colaboradores-autopreenchimento.md`.
- Os arquivos legados do Supabase/Lovable foram removidos do caminho crítico do app.

## Fases da migração

### Fase 0 - Inventário e congelamento
- Mapear todos os pontos de uso do Supabase no front.
- Congelar mudanças estruturais no schema antigo enquanto o novo backend é desenhado.
- Definir se a autenticação nova vai começar por e-mail/senha ou também por Google OAuth.
- Situação atual: o caminho crítico já foi limpo e os restos legados principais foram removidos.

### Fase 1 - Bootstrap do backend
- Criar `server/` ou `backend/` com Express.
- Configurar TypeScript, lint, env loader e logger.
- Criar healthcheck (`GET /health`).
- Configurar CORS e tratamento centralizado de erros.

### Fase 2 - Autenticação
- Criar cadastro, login, logout, sessão atual e refresh de token.
- Criar recuperação e redefinição de senha.
- Criar tabela de usuários, papéis e tokens de sessão.
- Substituir `useAuth` e a proteção de rotas do front.
- Backlog deste corte: Google OAuth e reset de senha continuam fora do escopo imediato.

### Fase 3 - Schema do banco
- Migrar `profiles`, `user_roles`, `projects`, `activities`, `requesters` e `comments`.
- Replicar índices e relacionamentos relevantes.
- Ajustar tipos que não existem no MySQL/MariaDB da mesma forma que no PostgreSQL.
- Criar seeds iniciais e, se necessário, um script de importação do Supabase.

### Fase 4 - API de domínio
- Criar CRUD REST para `projects`, `activities` e `requesters`.
- Criar endpoints de listagem com filtros, paginação e ordenação.
- Criar endpoints específicos para Kanban, dashboard e métricas agregadas.
- Criar validação de payload com `zod` ou equivalente.

### Fase 5 - Migração do front
- Trocar o client Supabase por um client HTTP interno.
- Manter os componentes, telas e layout.
- Adaptar hooks de auth e queries/mutations para a nova API.
- Preservar a UX atual para que a mudança fique invisível ao usuário final.
- Estado atual: implementado no front, com `src/integrations/api/*`, `useAuth`, guarda de rotas e CRUDs consumindo o Express.
- Pendências explícitas: OAuth Google e redefinição de senha ainda não foram migrados para o backend Express.

### Fase 6 - Segurança e governança
- Recriar RBAC no backend com middleware.
- Implementar logs de auditoria.
- Aplicar rate limiting e validação de entrada.
- Padronizar respostas de erro.

### Fase 7 - Testes e corte
- Testes de integração do backend.
- Smoke test do front com API nova.
- Validação dos fluxos de login, CRUD, filtros e Kanban.
- Corte gradual ou troca total, dependendo do risco aceito.

## Mapeamento atual -> novo backend

### `profiles`
- Guarda dados públicos do usuário.
- Continua com `id`, `full_name`, `avatar_url`, `area`, `phone`, `created_at`, `updated_at`.

### `user_roles`
- Substitui `auth.users` + RLS para controle de papel.
- Recomendado criar tabela de papéis separada para permitir múltiplos papéis por usuário.

### `projects`
- Mantém hierarquia via `parent_id`.
- `owner_id` e `created_by` passam a apontar para `users` do novo backend.

### `activities`
- Mantém colunas de prioridade, status, GitHub e vínculos.
- `tags` deve virar `JSON` ou tabela relacional separada.
- `priority_score` deve continuar calculado no banco ou na camada de serviço.

### `requesters`
- Mantém cadastro de áreas e contatos.
- `created_by` passa a apontar para o usuário do novo sistema.

### `comments`
- Fica pronto para a próxima etapa da UI.
- Deve continuar referenciando `activities` e `users`.

## Pontos do front que serão trocados

- `src/hooks/use-auth.ts`
- `src/routes/__root.tsx`
- `src/routes/auth.tsx`
- `src/routes/reset-password.tsx`
- `src/routes/_authenticated/route.tsx`
- `src/components/app-layout.tsx`
- `src/routes/_authenticated/dashboard.tsx`
- `src/routes/_authenticated/activities.tsx`
- `src/routes/_authenticated/projects.tsx`
- `src/routes/_authenticated/requesters.tsx`
- Status: migrados para client HTTP próprio, mantendo a UI existente.
- Legado Supabase/Lovable removido do código ativo.

## Entregáveis da migração

- API Express funcional.
- Banco MySQL/MariaDB com schema equivalente.
- Auth própria funcional.
- Front apontando para a API nova com sessão por cookie.
- Documentação atualizada.
- Release process padronizado com `standard-version`.

## Critério de pronto

A migração só deve ser considerada concluída quando:
- O front não depender mais do SDK Supabase no fluxo principal.
- Login/cadastro funcionarem na API nova.
- Recuperação de senha e OAuth Google ficarem implementados ou documentados como backlog assumido.
- CRUDs principais funcionarem com o novo banco.
- O changelog estiver sendo gerado pelo fluxo de release.
