# Backend Domain API

## O que foi adicionado

- CRUD REST para `projects` em `backend/src/routes/projects.ts`.
- CRUD REST para `requesters` em `backend/src/routes/requesters.ts`.
- CRUD REST para `activities` em `backend/src/routes/activities.ts`.
- Resumo executivo em `backend/src/routes/dashboard.ts`.
- Repositório SQL em `backend/src/domain/repository.ts`.
- Validação de payload em `backend/src/domain/schemas.ts`.

## Contrato de datas

- `projects.start_date`, `projects.end_date_planned` e `projects.end_date_actual` aceitam datas no formato `YYYY-MM-DD`.
- `activities.start_at`, `activities.due_at` e `activities.completed_at` aceitam:
  - `datetime-local` do browser, por exemplo `2026-06-22T14:30`
  - ISO 8601 com timezone, por exemplo `2026-06-22T17:30:00.000Z`
  - `null` ou string vazia, que viram `null`
- A API normaliza os valores antes de gravar no MySQL/MariaDB.
- Isso evita erro quando o front envia o valor direto de `<input type="datetime-local">`.

## Contrato GitHub

- `projects.has_github` indica se o projeto tem vínculo GitHub ativo.
- `projects.github_repo_url` guarda a URL do repositório associado ao projeto.
- `projects.github_collaborators` guarda uma lista JSON de colaboradores ou handles do projeto.
- `activities.github_repo_url` e `activities.github_collaborators` podem ser preenchidos manualmente ou herdados do projeto ao selecionar `project_id`.
- Ao criar ou atualizar uma atividade com `project_id`, o backend preenche os campos GitHub com os dados do projeto quando eles ainda não vieram no payload.
- O front também replica esse autopreenchimento para manter a edição consistente com a API.

## Endpoints

### Projects

- `GET /api/projects`
- `POST /api/projects`
- `PATCH /api/projects/:id`
- `DELETE /api/projects/:id`

### Requesters

- `GET /api/requesters`
- `POST /api/requesters`
- `PATCH /api/requesters/:id`
- `DELETE /api/requesters/:id`

### Activities

- `GET /api/activities`
- `POST /api/activities`
- `PATCH /api/activities/:id`
- `DELETE /api/activities/:id`

### Dashboard

- `GET /api/dashboard/summary`

### Filtros de atividades
- A listagem de atividades aceita start_from, start_to, due_from e due_to no formato YYYY-MM-DD.
- A interface oferece períodos rápidos de 7, 15 e 30 dias, além de período personalizado para sprint.
- A aba Organizar agrupa as atividades por projeto, por meta vinculada e por atividades sem vínculo.

### Categorias e tipos
- CRUD autenticado em GET/POST /api/catalogs/categories e PATCH/DELETE /api/catalogs/categories/:id.
- CRUD autenticado em GET/POST /api/catalogs/types e PATCH/DELETE /api/catalogs/types/:id.
- A tela de atividades carrega esses catálogos e oferece seleção dos valores cadastrados.

### Metas

- CRUD autenticado em `GET/POST /api/goals`, `PATCH/DELETE /api/goals/:id`.
- `GET /api/goals/dashboard` retorna totais, média de atingimento, distribuição por status e visão mensal.
- Metas aceitam `target_value`, `current_value`, `unit`, `period_start`, `period_end` e vínculos opcionais com pessoa (`owner_id`), projeto (`project_id`) e atividade (`activity_id`).
- O percentual de atingimento é calculado pela API a partir de `current_value / target_value`, limitado visualmente a 100% no front.

## Observação

Todos os endpoints acima exigem sessão autenticada. Sem token/cookie válido, o backend responde `401`.
