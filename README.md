# Atlas — Sistema de Gestão e Controle de Atividades

Atlas é uma plataforma web moderna para centralizar, organizar, acompanhar e auditar atividades, projetos e demandas. Projetada com foco em **rastreabilidade, priorização inteligente e observabilidade**, oferece uma interface densa e rápida no estilo **Linear**.

---

## Visão Geral

| | |
|---|---|
| **Objetivo** | Centralizar projetos, atividades e demandas com rastreabilidade total |
| **Público-alvo** | Times de tecnologia, gestão de projetos e operações |
| **Modelo** | SaaS multiusuário com controle de acesso por papéis (RBAC) |
| **Interface** | Tema escuro denso, responsivo, inspirado no Linear |

---

## Funcionalidades da v1 (MVP)

### Autenticação e Acesso
- Login com e-mail e senha
- Perfis de usuário automáticos
- **RBAC** com 3 papéis: `admin`, `gestor`, `usuario`
- Login com Google OAuth e recuperação de senha ficaram como próximas etapas do backend Express

### Dashboard Executivo
- 7 métricas principais (total, abertas, em andamento, concluídas, atrasadas, projetos ativos/concluídos)
- 4 gráficos interativos (Recharts):
  - Atividades por status (barra)
  - Atividades por prioridade (pizza)
  - Atividades por categoria (barra horizontal)
  - Evolução mensal de concluídas (linha)

### Projetos
- CRUD completo
- Hierarquia: projeto pai / subprojeto (`parent_id`)
- Status: Planejado, Em Andamento, Pausado, Concluído, Cancelado
- Datas de início, fim previsto e fim real

### Atividades
- CRUD completo com campos ricos
- **Kanban arrastável** (drag-and-drop) com 6 colunas
- Visualização em lista com filtros avançados
- **Score de prioridade automático** calculado a partir de:
  - Prioridade (1–4)
  - Urgência (1–4)
  - Impacto (1–4)
- Campos: categoria, tipo, datas, horas estimadas/gastas, prazo, responsável, solicitante, projeto vinculado
- Integração com GitHub (issue e PR vinculados)
- Tags

### Solicitantes
- CRUD de base de pessoas/áreas que abrem demandas
- Campos: nome, e-mail, telefone, área, observações

### Segurança
- Row Level Security (RLS) em todas as tabelas
- Políticas granulares por papéis (`has_role` com `SECURITY DEFINER`)
- Auditoria automática de `updated_at`
- Trigger de criação automática de perfil ao cadastrar usuário

---

## Arquitetura

```text
┌─────────────────┐
│   TanStack Start │  ← Full-stack React 19 (Vite 7)
│   React 19       │
│   Tailwind CSS 4 │
└────────┬────────┘
         │
┌────────▼────────┐
│  TanStack Query │  ← Cache, sincronização, mutations
│  Recharts       │  ← Gráficos executivos
│  Sonner         │  ← Toasts
│  Radix + shadcn │  ← Componentes UI
└────────┬────────┘
         │
┌────────▼────────┐
│  API Express    │  ← Backend próprio em TypeScript
│  MySQL/MariaDB  │  ← Dados relacionais
│  Cookie Session │  ← Sessões httpOnly
└─────────────────┘
```

---

## Tech Stack

| Camada | Tecnologia |
|--------|-----------|
| Framework | TanStack Start v1 (React 19 + Vite 7) |
| Linguagem | TypeScript 5.8 (strict) |
| Estilos | Tailwind CSS 4 + `tw-animate-css` |
| Componentes | Radix UI + shadcn/ui |
| Gráficos | Recharts |
| Ícones | Lucide React |
| Formulários | React Hook Form + Zod |
| Toasts | Sonner |
| Backend | Express + TypeScript |
| Banco | MySQL 8 / MariaDB 10.6+ |
| Auth | Sessão própria em cookie httpOnly |
| Query / Cache | TanStack Query v5 |
| Fonts | Inter, Inter Tight, JetBrains Mono |

---

## Estrutura de Diretórios

```text
src/
├── routes/                    # Rotas baseadas em arquivos (TanStack Router)
│   ├── __root.tsx             # Layout raiz + providers + SEO
│   ├── index.tsx              # Landing page
│   ├── auth.tsx               # Login / Cadastro / Recuperação
│   ├── reset-password.tsx     # Redefinição de senha
│   └── _authenticated/      # Rotas protegidas (layout + gate de auth)
│       ├── route.tsx          # Layout autenticado (sidebar)
│       ├── dashboard.tsx      # Dashboard executivo
│       ├── activities.tsx     # Kanban + lista de atividades
│       ├── projects.tsx       # CRUD de projetos
│       └── requesters.tsx     # CRUD de solicitantes
├── components/
│   ├── ui/                    # Componentes shadcn/ui (Dialog, Badge, Select, etc.)
│   └── app-layout.tsx         # Sidebar + navegação principal
├── hooks/
│   └── use-auth.ts            # Hook de sessão e roles
├── lib/
│   └── constants.ts           # Enums, cores e utilitários
├── integrations/
│   ├── api/
│   │   ├── client.ts          # Client HTTP do Express
│   │   ├── auth.ts            # Helpers de sessão/auth
│   │   └── domain.ts          # CRUD + dashboard contra a API
│   ├── supabase/
│   │   └── ...                # Legado de transição, ainda não removido
│   └── lovable/
│       └── index.ts           # Legado de transição, ainda não removido
└── styles.css                 # Tema escuro, tokens CSS, fontes

supabase/
└── migrations/
    ├── 20260616140932_*.sql   # Schema completo: enums, tabelas, RLS, triggers
    └── 20260616141027_*.sql   # Hardening: revogação de permissões públicas
```

---

## Schema do Banco

### Enums

| Enum | Valores |
|------|---------|
| `app_role` | `admin`, `gestor`, `usuario` |
| `activity_status` | `backlog`, `planejada`, `em_desenvolvimento`, `em_homologacao`, `bloqueada`, `concluida`, `cancelada` |
| `priority_level` | `baixa`, `media`, `alta`, `critica` |
| `impact_level` | `baixo`, `medio`, `alto`, `critico` |
| `project_status` | `planejado`, `em_andamento`, `pausado`, `concluido`, `cancelado` |

### Tabelas Principais

| Tabela | Propósito |
|--------|-----------|
| `profiles` | Perfil do usuário (nome, avatar, área, telefone) |
| `user_roles` | Papéis do usuário (1-N, separado da tabela de perfis) |
| `projects` | Projetos com hierarquia (`parent_id`) e status |
| `activities` | Atividades/demandas com priorização, prazos, GitHub |
| `requesters` | Base de solicitantes/áreas |
| `comments` | Comentários em atividades (preparado para v2) |

### Índices

- `idx_activities_status` — filtro por status
- `idx_activities_project` — join com projeto
- `idx_activities_assignee` — filtro por responsável
- `idx_comments_activity` — join de comentários

---

## Segurança (RLS)

Todas as tabelas do schema `public` possuem **Row Level Security** habilitado com políticas granulares:

- **Leitura**: autenticados podem ler dados gerais (projetos, atividades, solicitantes, comentários)
- **Inserção**: vinculada ao `auth.uid()` do criador
- **Atualização**: criador, responsável, `admin` ou `gestor`
- **Exclusão**: apenas `admin` (ou `gestor` em atividades)
- **Roles**: função `has_role(uuid, app_role)` com `SECURITY DEFINER` evita recursão de RLS

---

## Score de Prioridade

O campo `priority_score` é calculado automaticamente pelo banco (coluna `GENERATED ALWAYS`):

```
priority_score = prioridade(1–4) + urgência(1–4) + impacto(1–4)
```

Maior score = maior prioridade. Ordenação padrão das atividades é decrescente por score.

---

## Backend Express

- O scaffold inicial do backend vive em `backend/`.
- Execute `npm run backend:dev` para subir a API local com healthcheck.
- O front já consome a API própria via `src/integrations/api/*`.
- O front usa `/api` por padrão no dev com proxy. Se precisar chamar a API direto, ajuste `VITE_API_BASE_URL`.

## Auth Própria

- Endpoints iniciais: `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/logout`.
- Sessões persistidas em MySQL/MariaDB via tabela `sessions`.
- O front usa `credentials: include` e depende do cookie httpOnly emitido pela API.

## API de Domínio

- CRUD REST inicial para `projects`, `requesters` e `activities`.
- Resumo executivo em `GET /api/dashboard/summary`.
- O front atualmente consome esses endpoints diretamente nas telas principais.
- Detalhes em `docs/backend/domain-api.md`.

## Uso Local

### Subir o backend

1. Garanta que `backend/.env` esteja configurado com `DATABASE_URL`, `JWT_SECRET` e `CORS_ORIGIN`.
2. Rode `npm run backend:dev`.
3. Verifique `GET /api/health` e `GET /api/ready`.

### Subir o front

1. Use `VITE_API_BASE_URL=/api` no `.env` do front.
2. Rode `npm run dev`.
3. A interface vai chamar a API por proxy local no mesmo origin do Vite.

### Testar atividade

- O formulário de atividade usa `datetime-local` e o front converte para ISO antes de enviar.
- A API também aceita `datetime-local` cru, ISO 8601 e `null` nas datas `start_at`, `due_at` e `completed_at`.
- Se a atividade for `concluida`, `completed_at` pode ser preenchido automaticamente pelo front ou pela API.

### Smoke test

- Cadastrar usuário em `/auth/register`.
- Fazer login em `/auth/login`.
- Criar uma atividade em `/activities`.
- Confirmar que a lista e o dashboard refletem o novo registro.

## Commit Guidado

- `npm run commit` usa `standard-commit` para escrever commits no padrão Conventional Commits.
- O `commit-msg` hook bloqueia mensagens inválidas automaticamente.
- `npm run release` continua usando `standard-version` para versionar e gerar o changelog.
- `npm run commitlint -- --from origin/main` valida o histórico antes do release.

## Migração e Releases

- Plano de migração para Express + MySQL/MariaDB: `docs/migration/express-mysql-plan.md`
- Fluxo de release com changelog: `docs/release/standard-version.md`

## Roadmap (Futuro)

| Funcionalidade | Fase |
|----------------|------|
| Roadmap / Gantt | v2 |
| Auditoria de logs (audit trail) | v2 |
| Sistema de comentários (UI) | v2 |
| Upload de anexos | v2 |
| Exportação PDF / Excel | v2 |
| Notificações push / e-mail | v2 |
| SLA e alertas de atraso | v2 |
| Tempo médio de conclusão | v2 |
| Ranking de demandas por solicitante | v2 |
| Indicadores de produtividade e gargalos | v2 |
| Webhooks para integrações | v3 |

---

## Licença

Uso interno / proprietário.

---

> **Atlas** — *A plataforma para times que entregam com clareza.*
