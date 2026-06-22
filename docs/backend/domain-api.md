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

## Observação

Todos os endpoints acima exigem sessão autenticada. Sem token/cookie válido, o backend responde `401`.
